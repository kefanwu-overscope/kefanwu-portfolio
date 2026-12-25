// Naming parts, in one short language for the card's motion, the arrival's steps and the exhibit:
//   'group:hub'               the package's group of that name
//   'name:hub_body'           one part              'name^:brake_pin_'   every part whose name begins so
//   'material^:Dark steel'    by the name of a finish
//   'group:frame & !name^:tube'   all of these hold; ! turns one round
//   '*'                       everything
// A list of them means any of them.
const FIELDS = { group: (part) => [part.group || ''], name: (part) => [part.name], material: (part) => part.materials };
const cache = new Map();
function compile(text) {
  if (text === '*') return () => true;
  const tests = text.split(' & ').map((term) => {
    const found = /^(!?)(group|name|material)(\^?):(.+)$/.exec(term.trim());
    if (!found) throw new Error(`Cannot read the selector "${text}"`);
    const [, not, field, starts, value] = found;
    return (part) => FIELDS[field](part).some((own) => (starts ? own.startsWith(value) : own === value)) !== Boolean(not);
  });
  return (part) => tests.every((test) => test(part));
}
export function matches(selector, part) {
  if (Array.isArray(selector)) return selector.some((one) => matches(one, part));
  if (!cache.has(selector)) cache.set(selector, compile(selector));
  return cache.get(selector)(part);
}
