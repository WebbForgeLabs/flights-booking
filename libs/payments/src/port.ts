export type ChargeInput = {
  pan: string;
  cvv: string;
  mes: number;
  ano: number;
  amountCentavos: number;
};

export type ChargeResult =
  | { status: 'approved'; last4: string }
  | { status: 'declined'; last4: string };

export interface PaymentPort {
  charge(input: ChargeInput): Promise<ChargeResult>;
}
