# Getting Started with Types

While this isn't a course on TypeScript or Python type hints, it's still useful to have some idea of how to create minimal setups to get you started. LLMs are do better when prompts are detailed, and type annotations in code provide clear information about the data flowing through your system. It's usually easier to add types than it is to try and explain everything they imply with words.

As we work on subsequent labs and assignments, you are encouraged to start adding types to your code, and becoming more familiar with how to use them effectively. You can and should use LLMs to help guide you through this process. The benefit of this learning will be better prompting and responses from models when you discuss your code.

## TypeScript Setup

To use TypeScript in node.js, you need to install the TypeScript compiler (`tsc`), as well as the TypeScript [type definitions for node.js](https://definitelytyped.org/) itself. Both should be included as `devDependencies`.

```bash
npm install --save-dev typescript @types/node
```

> [!TIP]
> Most modules on NPM ship with type definitions, and those that don't usually have community-authored types you can get via Definitely Typed. For an NPM package named `foo`, you would look for a sister package with the types named `@types/foo`.

You should also create a configuration file for the TypeScript compiler, `tsconfig.json`:

```bash
npx tsc --init
```

> [!TIP]
> Node.js has been slower to adopt TypeScript support than some other JavaScript runtimes, which is partly due to the timing of each runtime's creation. Both [bun](https://bun.com/) and [deno](https://deno.com/) are compatible with node.js, but support TypeScript without additional setup. Node.js still requires some manual configuration. Browsers do not support TypeScript at all, so web projects that use TypeScript must transpile and bundle their code.

The various [options you can use for `tsconfig.json`](https://www.typescriptlang.org/docs/handbook/tsconfig-json.html) is a large topic, and not something we'll dive into deeply.

Here is a minimal `tsconfig.json` for JavaScript devs transitioning to TypeScript, which uses [CommonJS](https://en.wikipedia.org/wiki/CommonJS) (e.g., `require()` and `module.exports`), looks for source code in `./src` and compiles to `./dist`, and relaxes some typechecking rules (`"strict": false`):

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": false,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules"]
}
```

A similar but more modern `tsconfig.json` that uses [ES Modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules) (e.g., `import` and `export`) might look like this:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "nodenext",
    "outDir": "./dist",
    "rootDir": "./src",

    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules"]
}
```

> [!NOTE]
> A note on package.json: If you add `"type": "module"` to your package.json, Node.js enforces strict ES Module rules. This means you must include file extensions in your imports (e.g., `import { x } from './utils.js'` instead of `'./utils'`). If you omit `"type": "module"`, TypeScript (with the `nodenext` setting above) will automatically compile your `import` syntax into CommonJS (`require`) format. This allows you to write modern syntax while still using extension-less imports.

### Running the TypeScript Compiler

Once you have your configuration and some `.ts` files in your `src/` folder, you need to run the compiler. This process checks your code for type errors and, if successful, generates the JavaScript files in your `dist` folder.

To run the compiler once:

```bash
npx tsc
```

To run the compiler and report only on type issues (i.e., not generate any code):

```bash
npx tsc --noEmit
```

To run the compiler in "watch mode" (automatically recompiling when you save a file):

```bash
npx tsc --watch
```

After compilation, you run your code using standard node commands pointing to the output directory:

```bash
node dist/index.js
```

## Python Setup

Python handles types differently than TypeScript. In Python, type hints are **ignored at runtime**. This means you can run a Python script full of type errors, and it will execute without complaint until it hits a specific line that crashes.

To get the benefits of typing, you must use a static type checker like `mypy`.

```bash
pip install mypy
```

### Configuration

Similar to TypeScript's `tsconfig.json`, `mypy` has its own [configuration file](https://mypy.readthedocs.io/en/stable/config_file.html). Here's a minimal `mypy.ini` configuration:

```ini
[mypy]
python_version = 3.10
warn_return_any = True
disallow_untyped_defs = True
```

### Writing and Checking Types

In Python, you add types using the colon syntax for variables and arguments, and the arrow syntax for return values.

```python
# main.py

def calculate_total(price: float, tax: float) -> float:
    return price * (1 + tax)

# This is valid code, but mypy will flag an error because
# the second argument is a string, not a float.
print(calculate_total(100.0, "0.05"))
```

To check your code, run `mypy` against your file or directory:

```bash
mypy main.py
```

If you run `python main.py`, the script will crash with a `TypeError` during execution. However, running `mypy main.py` will catch the error _before_ you run the code, outputting:

```sh
main.py:6: error: Argument 2 to "calculate_total" has incompatible type
"str"; expected "float"  [arg-type]
```

## Type Examples

The type systems of TypeScript and Python are extensive, and learning them takes a long time. As we begin, a few big ideas are important to understand.

### TypeScript Example

```ts
// 1. Generic Function (Works on any type T)
function getLast<T>(arr: T[]): T | undefined {
  return arr[arr.length - 1];
}

// 2. Type vs Interface (type for primitives, interface for object shapes)
type Status = 'active' | 'suspended';

interface Student {
  name: string;
  status: Status;
  grades: number[];
}

// 3. Function with Union Return
function getSummary(s: Student): string | number {
  if (s.status === 'suspended') {
    return 'Locked';
  }
  // Use our generic function here, specifying we expect a `number` type
  return getLast<number>(s.grades) || 0;
}

// Usage A: Explicit variable typing
const s1: Student = {
  name: 'Alice',
  status: 'active',
  grades: [80, 95],
};
console.log(getSummary(s1));

// Usage B: Inline (implicit typing due to function expectations)
console.log(
  getSummary({
    name: 'Bob',
    status: 'suspended',
    grades: [70],
  })
);
```

### Python Example

```python
from typing import List, Union, TypedDict, Literal, TypeVar, Optional

# 1. Generic Function Setup
T = TypeVar("T")

def get_last(arr: List[T]) -> Optional[T]:
    return arr[-1] if arr else None

# 2. Literal & TypedDict
Status = Literal["active", "suspended"]

class Student(TypedDict):
    name: str
    status: Status
    grades: List[float]

# 3. Function with Union Return
def get_summary(s: Student) -> Union[str, float]:
    if s["status"] == "suspended":
        return "Locked"
    # Use our generic function here
    return get_last(s["grades"]) or 0.0

# Usage A: Explicit Variable
s1: Student = {
    "name": "Alice", "status": "active", "grades": [80.0, 95.0]
}
print(get_summary(s1))

# Usage B: Inline (Implicit typing)
print(get_summary({
    "name": "Bob", "status": "suspended", "grades": [70.0]
}))
```
