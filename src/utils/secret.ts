import { readFileSync } from "node:fs";

export function readSecret(name: string): string {
    const file = process.env[`${name}_FILE`];

    const value = file
        ? readFileSync(file, "utf8").trim()
        : process.env[name];

    if (!value) {
        throw new Error(`Missing secret: ${name}`);
    }

    return value;
}