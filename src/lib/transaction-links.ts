import { getBillPayment, type BillLink } from "@/lib/bill-payments";
import { getOccurrenceRecord, type OccurrenceLink } from "@/lib/schedules";

export type TransactionLink = BillLink | OccurrenceLink;

// Saved together with the transaction, or not at all.
export function getLinkRecord(link: TransactionLink, transactionId: string) {
  return "billId" in link
    ? getBillPayment(link, transactionId)
    : getOccurrenceRecord(link, transactionId);
}
