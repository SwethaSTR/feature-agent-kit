#!/bin/bash
# Detect the primary programming language of the project
# Outputs one of: python, javascript, typescript, java, unknown

if [ -f "pom.xml" ] || [ -f "build.gradle" ]; then
  echo "java"
elif [ -f "tsconfig.json" ]; then
  echo "typescript"
elif [ -f "package.json" ]; then
  echo "javascript"
elif [ -f "requirements.txt" ] || [ -f "pyproject.toml" ] || [ -f "setup.py" ] || [ -f "setup.cfg" ]; then
  echo "python"
else
  echo "unknown"
fi
