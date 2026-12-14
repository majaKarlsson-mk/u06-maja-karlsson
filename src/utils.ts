export function asserNever(value: never): never {
    throw new Error(`Oväntat värde: ${JSON.stringify(value)}`);
}