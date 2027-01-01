import { Injectable } from '@angular/core';
import { ApiPlansService, IPlan, IPlanStorage, StorageKey, StorageService } from '@app/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { FileOpener } from '@capawesome-team/capacitor-file-opener';
import { Platform } from '@ionic/angular';

@Injectable({
  providedIn: 'root',
})
export class PlanService {
  private readonly timetableFolder = 'timetables';
  /** The same base directories that `cordova-plugin-file` used, so timetables that are already downloaded are still found. */
  private readonly baseDirectory: Directory;

  constructor(
    private readonly apiPlansService: ApiPlansService,
    private readonly platform: Platform,
    private readonly storageService: StorageService,
  ) {
    this.baseDirectory = this.platform.is('ios') ? Directory.LibraryNoCloud : Directory.External;
  }

  public async getTimetableList(course: string): Promise<IPlan[]> {
    return this.apiPlansService.findAll(course);
  }

  public async downloadTimetable(timetable: IPlan): Promise<void> {
    const fileBlob: Blob = await this.apiPlansService.download(timetable.id);
    await Filesystem.writeFile({
      path: this.getTimetablePath(timetable),
      data: await this.convertBlobToBase64(fileBlob),
      directory: this.baseDirectory,
      recursive: true,
    });
  }

  public async openTimetable(timetable: IPlan): Promise<void> {
    await FileOpener.openFile({
      path: await this.getTimetableUri(timetable),
      mimeType: 'application/pdf',
    });
  }

  /**
   * Rejects if the timetable is not downloaded yet.
   */
  public async checkTimetable(timetable: IPlan): Promise<void> {
    await Filesystem.stat({
      path: this.getTimetablePath(timetable),
      directory: this.baseDirectory,
    });
  }

  public async shareTimetableAsPdf(timetable: IPlan): Promise<void> {
    try {
      await Share.share({
        url: await this.getTimetableUri(timetable),
      });
    } catch (error) {
      if (error instanceof Error && error.message && error.message.includes('canceled')) {
        return;
      }
      throw error;
    }
  }

  public async shareTimetableAsICalendar(timetable: IPlan): Promise<void> {
    if (!timetable.iCalendarUrl) {
      return;
    }
    try {
      await Share.share({
        url: timetable.iCalendarUrl,
      });
    } catch (error) {
      if (error instanceof Error && error.message && error.message.includes('canceled')) {
        return;
      }
      throw error;
    }
  }

  public async setLastOpenedTimetable(timetable: IPlan): Promise<void> {
    let storageData: IPlanStorage | null = await this.storageService.retrieveData<IPlanStorage>(StorageKey.Plan);
    if (storageData) {
      storageData.lastOpenedTimetable = timetable;
    } else {
      storageData = { cache: [], lastOpenedTimetable: timetable };
    }
    await this.storageService.storeData<IPlanStorage>(StorageKey.Plan, storageData);
  }

  public async getLastOpenedTimetable(): Promise<IPlan | undefined> {
    const storageData: IPlanStorage | null = await this.storageService.retrieveData<IPlanStorage>(StorageKey.Plan);
    if (!storageData) {
      return;
    }
    return storageData.lastOpenedTimetable;
  }

  private getTimetablePath(timetable: IPlan): string {
    return `${this.timetableFolder}/${timetable.filename}`;
  }

  private async getTimetableUri(timetable: IPlan): Promise<string> {
    const { uri } = await Filesystem.getUri({
      path: this.getTimetablePath(timetable),
      directory: this.baseDirectory,
    });
    return uri;
  }

  private convertBlobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      // The result is a data URL. Filesystem expects only the Base64 part after the comma.
      reader.addEventListener('load', () => resolve((reader.result as string).split(',')[1]));
      reader.addEventListener('error', () => reject(reader.error));
      reader.readAsDataURL(blob);
    });
  }
}
