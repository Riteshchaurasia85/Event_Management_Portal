import QRCode from 'qrcode';

export async function generateTicketQrDataUrl(payload: {
  registrationCode: string;
  eventId: string;
  eventSlug: string;
  participantEmail: string;
}): Promise<string> {
  const encoded = JSON.stringify({
    code: payload.registrationCode,
    eventId: payload.eventId,
    slug: payload.eventSlug,
    email: payload.participantEmail,
  });

  return QRCode.toDataURL(encoded, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 280,
    color: {
      dark: '#111827',
      light: '#FFFFFF',
    },
  });
}
