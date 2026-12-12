#!/bin/sh
set -eu
# Linux x64 CI only. Verify official release archive hashes before extraction.
[ "$(uname -s)" = Linux ] && [ "$(uname -m)" = x86_64 ]
mkdir -p .local/ci-tools
cd .local/ci-tools
curl --fail --silent --show-error --location --proto '=https' --tlsv1.2 -o actionlint.tgz https://github.com/rhysd/actionlint/releases/download/v1.7.12/actionlint_1.7.12_linux_amd64.tar.gz
printf '%s  %s\n' 8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8 actionlint.tgz | sha256sum --check -
tar -xzf actionlint.tgz actionlint
curl --fail --silent --show-error --location --proto '=https' --tlsv1.2 -o gitleaks.tgz https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz
printf '%s  %s\n' 551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb gitleaks.tgz | sha256sum --check -
tar -xzf gitleaks.tgz gitleaks
printf '%s/.local/ci-tools\n' "$GITHUB_WORKSPACE" >> "$GITHUB_PATH"
