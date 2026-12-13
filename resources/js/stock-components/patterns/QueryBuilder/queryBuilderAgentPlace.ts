const PART_NAMES: Record<string, string> = {
    field: 'field',
    condition: 'condition',
    criteria: 'value',
    operator: 'AND/OR',
    delete: 'delete',
    moveup: 'move up',
    movedown: 'move down',
    add: 'add rule',
    row: 'rule',
    handle: 'handle',
};

export const QUERY_BUILDER_AGENT_HINT =
    'This has no actions of its own: its controls (ids starting "query-builder.", for example `query-builder.group-1.rule-2.field`) are used one at a time, as a person does: the "+ Add" buttons, the field list, the condition, the value, AND/OR, Move up, Move down and Delete.';

/** The place a part says it is at ("group 1 › rule 2 › value"), or nothing for a part that has none. */
export function agentPlaceOfPart(part: string): string | undefined {
    const rule = /^(\d+)\.(\d+)\.(\w+)$/.exec(part);
    if (rule) return `group ${Number(rule[1]) + 1} › rule ${Number(rule[2]) + 1} › ${PART_NAMES[rule[3]] ?? rule[3]}`;
    // The AND/OR between a group and the group above it belongs to the group it joins.
    const groupJoin = /^(\d+)\.group\.(\w+)$/.exec(part);
    if (groupJoin) return `group ${Number(groupJoin[1]) + 1} › ${PART_NAMES[groupJoin[2]] ?? groupJoin[2]}`;
    const group = /^(\d+)\.(\w+)$/.exec(part);
    if (group) return `group ${Number(group[1]) + 1} › ${PART_NAMES[group[2]] ?? group[2]}`;
    if (part === 'add-group') return 'add group';
    if (part === 'add-filter') return 'add filter';

    return undefined;
}
