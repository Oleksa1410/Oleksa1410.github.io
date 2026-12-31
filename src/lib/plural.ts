export function pluralizeUk(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const absolute = Math.abs(count)
  const lastDigit = absolute % 10
  const lastTwoDigits = absolute % 100
  let form = many
  if (lastDigit === 1 && lastTwoDigits !== 11) {
    form = one
  } else if (
    lastDigit >= 2 &&
    lastDigit <= 4 &&
    (lastTwoDigits < 12 || lastTwoDigits > 14)
  ) {
    form = few
  }
  return `${count} ${form}`
}
