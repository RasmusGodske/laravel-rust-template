---
status: not-yet
version: 1.0.0
---

The shipped image adds only what it cannot do without (`ca-certificates` and `curl` in the runtime, `clang` and `mold` in the build stage), but none of them is pinned to a version, and the dev container installs about thirty apt packages unpinned. Closing it means either pinning the apt versions or shrinking the dev container's list; a check would read the Dockerfiles.
