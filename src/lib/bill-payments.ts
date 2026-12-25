export type BillLink = { billId: string; billMonth: string };

export type BillPayment = BillLink & { id: string; transactionId: string };

// One for each bill and month. firestore.rules never lets it be replaced, so
// two tabs can't pay the same bill.
export function getBillPayment(link: BillLink, transactionId: string) {
  return {
    name: "billPayments" as const,
    id: `${link.billId}_${link.billMonth}`,
    details: { ...link, transactionId },
  };
}
