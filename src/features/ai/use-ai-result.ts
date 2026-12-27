import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from "firebase/firestore";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AiError, askAi } from "@/features/ai/ask-ai";
import { useUser } from "@/hooks/use-auth";
import { useSave } from "@/hooks/use-save";
import {
  promptVersion,
  readAiResult,
  type AiFeature,
  type AiInputs,
  type AiProblem,
  type AiResults,
} from "@/lib/ai";
import { getUserCollection } from "@/lib/firestore";

type SavedAnswer<Result> = {
  fingerprint: string;
  result: Result;
  createdAt: Timestamp;
};

type AiRequest = { status: "running" | AiProblem };

// Kept outside the pages, so leaving one doesn't lose its request or start a
// second one.
const requests = new Map<string, AiRequest>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function setRequest(id: string, request?: AiRequest) {
  if (request) requests.set(id, request);
  else requests.delete(id);
  listeners.forEach((listener) => listener());
}

// A short code for the figures an answer is about. Any change gives another one.
function getFingerprint(input: object) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const character of JSON.stringify([promptVersion, input])) {
    const code = character.codePointAt(0)!;
    a = Math.imul(a ^ code, 2_654_435_761);
    b = Math.imul(b ^ code, 1_597_334_677);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

export type AiState<Result> = {
  status: "checking" | "running" | "idle" | AiProblem;
  answer?: { result: Result; writtenAt: Date; isOld: boolean };
  ask: () => void;
};

// There is one saved answer for each feature and month. It only asks Gemini when
// ask() is called.
export function useAiResult<Feature extends AiFeature>(
  feature: Feature,
  month: string,
  input: AiInputs[Feature] | undefined,
): AiState<AiResults[Feature]> {
  const user = useUser();
  const save = useSave();
  const { uid } = user;
  const answerId = `${feature}_${month}`;
  const requestId = `${uid}_${answerId}`;
  const request = useSyncExternalStore(subscribe, () =>
    requests.get(requestId),
  );
  const [saved, setSaved] = useState<{
    id: string;
    answer?: SavedAnswer<AiResults[Feature]>;
  }>();

  useEffect(
    () =>
      onSnapshot(
        doc(getUserCollection(uid, "aiResults"), answerId),
        { includeMetadataChanges: true },
        (snapshot) => {
          // Until the server answers, a missing one may just not be loaded.
          if (!snapshot.exists() && snapshot.metadata.fromCache) return;
          setSaved({
            id: answerId,
            answer: snapshot.data({ serverTimestamps: "estimate" }) as
              SavedAnswer<AiResults[Feature]> | undefined,
          });
        },
        () => setSaved({ id: answerId }),
      ),
    [uid, answerId],
  );

  async function ask() {
    if (!input || requests.get(requestId)?.status === "running") return;
    setRequest(requestId, { status: "running" });
    try {
      const result = await askAi(user, feature, input);
      save(
        setDoc(doc(getUserCollection(uid, "aiResults"), answerId), {
          feature,
          month,
          fingerprint: getFingerprint(input),
          result,
          createdAt: serverTimestamp(),
        }),
        "We couldn't save your money guide",
      );
      setRequest(requestId);
    } catch (error) {
      setRequest(requestId, {
        status: error instanceof AiError ? error.problem : "unavailable",
      });
    }
  }

  const isChecked = saved?.id === answerId;
  const answer = isChecked ? saved.answer : undefined;
  const result = answer && input && readAiResult(feature, answer.result, input);

  return {
    status: request?.status ?? (isChecked ? "idle" : "checking"),
    answer: result && {
      result,
      writtenAt: answer.createdAt.toDate(),
      isOld: answer.fingerprint !== getFingerprint(input),
    },
    ask: () => void ask(),
  };
}
