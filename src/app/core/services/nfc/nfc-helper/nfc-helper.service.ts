import { Injectable } from '@angular/core';
import { NfcUtils } from '@capawesome-team/capacitor-nfc';

@Injectable({
  providedIn: 'root',
})
export class NfcHelperService {
  constructor() {}

  public convertHexToBytes(hex: string): number[] {
    return NfcUtils.convertHexToBytes({ hex }).bytes;
  }

  public convertBytesToHex(bytes: number[]): string {
    return NfcUtils.convertBytesToHex({ bytes }).hex;
  }

  public convertHexToNumber(hex: string): number {
    return NfcUtils.convertHexToNumber({ hex }).number;
  }
}
