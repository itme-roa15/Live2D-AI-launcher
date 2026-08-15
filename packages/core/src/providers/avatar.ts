export interface AvatarProvider {
  readonly name: string
  setExpression(expression: string): void
  setMouthOpen(value: number): void
  dispose(): Promise<void>
}
