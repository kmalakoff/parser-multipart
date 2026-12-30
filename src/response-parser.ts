import BodyHeaders from './lib/body-headers.ts';
import parseHeader from './lib/parse-header.ts';
import parseStatus from './lib/parse-status.ts';
import parseText from './lib/parse-text.ts';
import ResponseParsed from './response-parsed.ts';

export const ParseStatus = {
  Headers: 1,
  Body: 2,
} as const;

export interface ParsingState {
  status: (typeof ParseStatus)[keyof typeof ParseStatus];
  lines: string[];
}

export default class MultipartResponse {
  contentType: string;
  headers: BodyHeaders | null = null;
  body: string | null = null;

  private _parsingState: ParsingState | null = {
    status: ParseStatus.Body,
    lines: [],
  };

  constructor(contentType: string) {
    if (contentType === undefined) throw new Error('Response missing a content type');
    this.contentType = contentType;
    if (this.contentType === 'application/http') {
      this.headers = new BodyHeaders();
      (this._parsingState as ParsingState).status = ParseStatus.Headers;
    }
  }

  done(): boolean {
    return !this._parsingState;
  }

  parse(text: string): void {
    parseText(this, text);
  }

  push(line: string | null): void {
    if (!this._parsingState) throw new Error('Attempting to parse a completed response');
    if (line === null) {
      if (this._parsingState.status !== ParseStatus.Body) throw new Error('Unexpected parsing state');
      const lines = this._parsingState.lines;
      // a single blank line may precede the closing boundary; it is not part of the body
      if (lines.length && !lines[lines.length - 1].length) lines.pop();
      this.body = lines.join('\r\n');
      this._parsingState = null;
      return;
    }

    if (this._parsingState.status === ParseStatus.Headers) {
      if (!line.length) this._parsingState.status = ParseStatus.Body;
      else if (!parseStatus(this.headers as BodyHeaders, line)) parseHeader((this.headers as BodyHeaders).headers, line, ':');
    } else if (this._parsingState.status === ParseStatus.Body) {
      this._parsingState.lines.push(line);
    }
  }

  get response(): Response {
    if (this._parsingState) throw new Error('Attempting to use an incomplete response');
    return new ResponseParsed(this) as Response;
  }
}
