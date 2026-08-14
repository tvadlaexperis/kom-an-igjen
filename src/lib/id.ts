import { customAlphabet, nanoid } from "nanoid";

const kortkodeAlfabet = "abcdefghijklmnopqrstuvwxyz0123456789";
const lagKortkode = customAlphabet(kortkodeAlfabet, 5);

export function nyId(): string {
  return nanoid();
}

export function nyKortkode(): string {
  return lagKortkode();
}
