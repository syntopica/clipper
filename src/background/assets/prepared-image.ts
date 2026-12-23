// An image ready to commit: its final bytes and the extension its file gets.
export type PreparedImage = {
  bytes: ArrayBuffer
  extension: string
}
