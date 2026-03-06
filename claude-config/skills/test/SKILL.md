---
name: test
description: "Generate test cases and run all tests. Auto-detects language and test framework."
---

# Test Generation & Execution

Generate comprehensive tests and run the full test suite.

## Language Detection

Check for these files (in order) to detect the project language:
1. `pom.xml` or `build.gradle` → Java
2. `tsconfig.json` → TypeScript
3. `package.json` → JavaScript
4. `requirements.txt` or `pyproject.toml` or `setup.py` → Python

## Test Generation

If a specific source file is provided as argument, generate tests for it:

### Python Tests
- Create `tests/test_<module>.py`
- Use `pytest` style with descriptive function names
- Include: happy path, edge cases (None, empty, boundary), error cases (exceptions)
- Use `pytest.raises` for exception testing
- Add `pytest.mark.parametrize` for multiple inputs

### JavaScript/TypeScript Tests
- Create `__tests__/<module>.test.ts` or `<module>.test.ts` (match project convention)
- Use `describe`/`it` blocks with clear descriptions
- Include: happy path, edge cases, error handling, async scenarios
- Mock external dependencies with `jest.mock()` or `vi.mock()`

### Java Tests
- Create `src/test/java/<package>/Test<ClassName>.java` or `<ClassName>Test.java`
- Use JUnit 5 annotations (`@Test`, `@BeforeEach`, `@DisplayName`)
- Or TestNG if the project uses it (`@Test`, `@BeforeMethod`)
- Include: happy path, null inputs, boundary values, expected exceptions

## Test Execution

Run the appropriate command based on detected language:

### Python
```bash
python -m pytest --tb=short -v 2>&1
```

### JavaScript/TypeScript
```bash
# Check which runner is available
npx jest --verbose 2>&1
# OR
npx vitest run 2>&1
```

### Java
```bash
mvn test -Dsurefire.useFile=false 2>&1
```

## Output Format

```
## Test Results

**Language:** <detected>
**Framework:** <pytest/jest/vitest/junit/testng>

### Summary
- Total: X tests
- Passed: X
- Failed: X
- Skipped: X

### Failures (if any)
| # | Test Name | Error |
|---|-----------|-------|
| 1 | test_something | AssertionError: expected X got Y |

### Verdict: PASS / FAIL
```

## Post-Test Actions

- **All pass**: Create marker `mkdir -p .claude/hooks && touch .claude/hooks/.tests-passed`
- **Failures**: Print failure details, suggest fixes, do NOT create marker
