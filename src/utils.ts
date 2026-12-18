export function assertNever(value: never): never {
    throw new Error(`Oväntat värde: ${JSON.stringify(value)}`);
}

export function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}