import { Injectable } from '@nestjs/common';
import { ActionValidator } from '../modules/assistant/interfaces/assistant.interfaces';
import { sanitizeAction } from './action-validator';

@Injectable()
export class CognexaActionValidator implements ActionValidator {
  sanitize(raw: unknown): unknown | null {
    return sanitizeAction(raw);
  }
}
