/**
 * OTP delivery channels. Phase 1 implements email only; SMS can plug in later.
 */
export type OtpDeliveryChannel = "email" | "sms";

export type OtpSendPayload = {
  engagementId: string;
  recipient: string;
  clientName: string;
  code: string;
  expiresAt: Date;
};

export type OtpSendResult =
  | { ok: true; testMode: true; reason: string }
  | { ok: true; testMode: false; messageId?: string }
  | { ok: false; error: string };

export interface OtpDeliveryProvider {
  readonly channel: OtpDeliveryChannel;
  send(payload: OtpSendPayload): Promise<OtpSendResult>;
}
