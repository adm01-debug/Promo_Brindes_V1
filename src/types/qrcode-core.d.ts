declare module 'qrcode/lib/core/qrcode.js' {
  interface QrModules {
    size: number;
    data: Uint8Array;
  }
  const QRCode: {
    create(text: string, options?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H'; version?: number }): { modules: QrModules };
  };
  export default QRCode;
}
