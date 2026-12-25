import { Pencil, Plus } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CancelButton, Dialog, DialogForm } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { useUser } from "@/hooks/use-auth";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { closeDialog } from "@/hooks/use-modal";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useUserData } from "@/hooks/use-user-data";
import { createItem, getNewId, updateItem } from "@/lib/firestore";
import type { PaymentMethod } from "@/lib/transactions";

const maxPaymentMethods = 20;
// firestore.rules checks the same limit.
const maxNameLength = 40;

// Transactions keep pointing to these, so they can be renamed but not deleted.
function PaymentMethodsPage() {
  const { uid } = useUser();
  const { paymentMethods } = useUserData();
  const showToast = useToast();
  const save = useSave();
  const [form, setForm] = useState<{ method?: PaymentMethod }>();
  const isFull = paymentMethods.length >= maxPaymentMethods;

  function savePaymentMethod(name: string) {
    const change = form?.method
      ? updateItem(uid, "paymentMethods", form.method.id, { name })
      : createItem(uid, "paymentMethods", getNewId(uid, "paymentMethods"), {
          name,
          order: Math.max(...paymentMethods.map(({ order }) => order)) + 1,
        });

    save(change, "We couldn't save that name");
    showToast({ message: form?.method ? "Name saved" : `${name} added` });
  }

  return (
    <>
      <PageHeader
        title="Payment methods"
        description="What you can pick when you add an expense."
        action={
          <Button
            variant="secondary"
            disabled={isFull}
            onClick={() => setForm({})}
          >
            <Plus className="size-4" aria-hidden />
            Add payment method
          </Button>
        }
      />
      {isFull && (
        <p className="text-muted">
          You can have up to {maxPaymentMethods}. Rename one you don't use.
        </p>
      )}
      <Card>
        <ul className="divide-y divide-border">
          {paymentMethods.map((method) => (
            <li key={method.id} className="flex min-h-14 items-center gap-3">
              <span className="min-w-0 flex-1 wrap-anywhere font-medium">
                {method.name}
              </span>
              <button
                type="button"
                aria-label={`Rename ${method.name}`}
                onClick={() => setForm({ method })}
                className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-foreground/5"
              >
                <Pencil className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </Card>
      {form && (
        <Dialog
          title={form.method ? "Rename payment method" : "Add payment method"}
          onClose={() => setForm(undefined)}
        >
          <PaymentMethodForm method={form.method} onSave={savePaymentMethod} />
        </Dialog>
      )}
    </>
  );
}

function PaymentMethodForm({
  method,
  onSave,
}: {
  method?: PaymentMethod;
  onSave: (name: string) => void;
}) {
  const { paymentMethods } = useUserData();
  const [errors, setErrors] = useState<{ name?: string }>({});
  const formRef = useFocusFirstError(errors);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    const isTaken = paymentMethods.some(
      (other) =>
        other.id !== method?.id &&
        other.name.toLowerCase() === name.toLowerCase(),
    );

    if (!name) setErrors({ name: "Enter a name." });
    else if (isTaken)
      setErrors({ name: "You already have a payment method with this name." });
    else {
      onSave(name);
      closeDialog(event.currentTarget);
    }
  }

  return (
    <DialogForm
      ref={formRef}
      onSubmit={handleSubmit}
      footer={
        <>
          <CancelButton />
          <Button type="submit">{method ? "Save name" : "Add"}</Button>
        </>
      }
    >
      <TextField
        label="Name"
        name="name"
        autoComplete="off"
        maxLength={maxNameLength}
        defaultValue={method?.name}
        hint={method && "Transactions you already added get the new name too."}
        error={errors.name}
      />
    </DialogForm>
  );
}

export { PaymentMethodsPage as Component };
