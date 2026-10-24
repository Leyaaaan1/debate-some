// An error that is safe to show the user. Anything else becomes a generic 500.
export class HttpError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}
