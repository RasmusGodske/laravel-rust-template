#!/usr/bin/env bash
# Installs, or refreshes, stock components from the stock-components registry.
#
#   STOCK_REGISTRY=<registry address> npm run stock:install                 every component, the tokens and the lint plugin
#   STOCK_REGISTRY=<registry address> npm run stock:install -- button       refresh one component
#
# The project owns the copied source afterwards: a refresh overwrites the files of what you name, so
# commit or review the diff. The registry address is never written into the repository: set it in
# your environment (a built registry served from a folder, or a published one).
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${STOCK_REGISTRY:?Set STOCK_REGISTRY to the address of the stock-components registry (the folder that holds r/stock-all.json)}"
items=("$@")
[[ ${#items[@]} -gt 0 ]] || items=(stock-all)
for item in "${items[@]}"; do
    npx --yes shadcn-vue@2.9.0 add "@stock/${item}" --yes --overwrite
done
