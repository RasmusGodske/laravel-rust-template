# The dev container: everything the project and its CI use, so nobody installs anything.
# Lightweight Ubuntu with zsh and the usual tools, Rust, Node, Postgres and a headless browser.
FROM ubuntu:24.04@sha256:168a88cc61bdd95c8f871e3903d4e0a525e340c2b28a70dadd6d1503ecc7c391

ARG USERNAME=dev
ARG RUST_TOOLCHAIN=1.100.1
ARG NODE_MAJOR=22
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates curl wget git gnupg sudo zsh locales openssh-client unzip xz-utils less \
        ripgrep jq neovim nano fd-find tree htop procps lsof \
        build-essential pkg-config libssl-dev clang mold \
        postgresql postgresql-client \
    && locale-gen en_US.UTF-8 \
    && rm -rf /var/lib/apt/lists/*

# GitHub CLI
RUN curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /usr/share/keyrings/githubcli-archive-keyring.gpg \
    && echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" > /etc/apt/sources.list.d/github-cli.list \
    && apt-get update && apt-get install -y --no-install-recommends gh && rm -rf /var/lib/apt/lists/*

# Node
RUN curl -fsSL https://deb.nodesource.com/setup_${NODE_MAJOR}.x | bash - \
    && apt-get install -y --no-install-recommends nodejs && rm -rf /var/lib/apt/lists/*

# A non-root user with the Postgres binaries on its path
RUN (userdel -r ubuntu 2>/dev/null || true) \
    && useradd -m -s /usr/bin/zsh -u 1000 ${USERNAME} \
    && echo "${USERNAME} ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/${USERNAME}
ENV PATH="/usr/lib/postgresql/16/bin:${PATH}"

USER ${USERNAME}
RUN git config --global --add safe.directory '*'
ENV HOME=/home/${USERNAME}
WORKDIR /home/${USERNAME}
ENV PATH="${HOME}/.cargo/bin:${HOME}/.laravel/bin:${HOME}/.local/bin:${PATH}"

# Rust, and the cargo tools CI uses
RUN curl -fsSL https://sh.rustup.rs | sh -s -- -y --profile minimal --default-toolchain ${RUST_TOOLCHAIN} -c clippy,rustfmt
RUN set -eux; arch=$(uname -m); \
    curl -fsSL https://get.nexte.st/latest/linux | tar -xz -C ${HOME}/.cargo/bin; \
    curl -fsSL "https://github.com/EmbarkStudios/cargo-deny/releases/download/0.22.3/cargo-deny-0.22.3-${arch}-unknown-linux-musl.tar.gz" | tar -xz --strip-components=1 -C ${HOME}/.cargo/bin "cargo-deny-0.22.3-${arch}-unknown-linux-musl/cargo-deny"; \
    curl -fsSL "https://github.com/mozilla/sccache/releases/download/v0.21.0/sccache-v0.21.0-${arch}-unknown-linux-musl.tar.gz" | tar -xz --strip-components=1 -C ${HOME}/.cargo/bin "sccache-v0.21.0-${arch}-unknown-linux-musl/sccache"; \
    gl_arch=$([ "$arch" = "x86_64" ] && echo x64 || echo arm64); \
    curl -fsSL "https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_${gl_arch}.tar.gz" | tar -xz -C ${HOME}/.cargo/bin gitleaks

# The Laravel CLI
RUN curl -fsSL https://laravel.com/install.sh | sh

# Node tools: the shadcn-vue CLI, a headless coding agent, and Playwright with Chromium for looking at pages
ENV NPM_CONFIG_PREFIX=${HOME}/.local
ENV PLAYWRIGHT_BROWSERS_PATH=${HOME}/.cache/ms-playwright
RUN npm install -g shadcn-vue@2.9.0 playwright@1.58.2 @anthropic-ai/claude-code \
    && sudo env "PATH=$PATH" "PLAYWRIGHT_BROWSERS_PATH=$PLAYWRIGHT_BROWSERS_PATH" ${HOME}/.local/bin/playwright install-deps chromium \
    && playwright install chromium

ENV SCCACHE_DIR=${HOME}/.cache/sccache
ENV RUSTC_WRAPPER=sccache
SHELL ["/usr/bin/zsh", "-c"]
