# Choosing a Parent

*WG document with proposed edits. Unchanged text is the original. Each proposed change is marked **[proposed]** and explained in the notes at the end.*

## Step 1: Enumerate sources of `Aggregate` relationships into a given node
- eg: HasComponent, HasAddIn, and their subtypes **[proposed: 1]**
- If there's one and only one aggregate into that node, that is the parent
- If there's more than one:
    - Select the parent based on NodeClass (OT, VT, DT, RT, V, M, O)
    - If there's more than one of the same NodeClass, prefer a non-folder over a folder **[proposed: 2]**
    - If there's still more than one, order by Source BrowseName alphabetically, the first one is the parent.
    - If BrowseNames are equal, order by Source NodeId **[proposed: 3]**
- For every candidate parent that was not selected, create a *special* graph relationship that keeps the OPC UA reference name, marked as a secondary parent: `UA-parent:OrganizedBy` (reverse: `UA-parent:Organizes`) **[proposed: 6]**
- Candidates found in Step 2 also become secondary-parent relationships, except one that is already the parent **[proposed: 4]**
- If no parent found, proceed to step 2

## Step 2: Enumerate sources of `Organize` relationships into a given node
- eg: Organizes
- If there's one and only one, that is the parent
- If there's more than one:
    - Select the parent based on NodeClass (OT, VT, DT, RT, V, M, O)
    - If there's more than one of the same NodeClass, prefer a non-folder over a folder **[proposed: 2]**
    - If there's still more than one, order by Source BrowseName alphabetically, the first one is the parent.
    - If BrowseNames are equal, order by Source NodeId **[proposed: 3]**
- For every candidate parent that was not selected, create a *special* graph relationship that keeps the OPC UA reference name, marked as a secondary parent **[proposed: 6]**
- If no parent, proceed to step 3

## Step 3: Enumerate sources of `HasEventSource` relationships into a given node
- eg: HasEventSource, HasNotifier **[proposed: 1]**
- If there's one and only one, that is the parent
- If there's more than one:
    - Select the parent based on NodeClass (O, V)
    - If there's more than one of the same NodeClass, order by Source BrowseName alphabetically, the first one is the parent.
    - If BrowseNames are equal, order by Source NodeId **[proposed: 3]**
- For every candidate parent that was not selected, create a *special* graph relationship that keeps the OPC UA reference name, marked as a secondary parent **[proposed: 6]**
- If no parent, proceed to step 4

## Step 4: Enumerate sources of `HasSubType` relationships into a given node
- eg: HasSubType
- If there's one and only one, that is the parent
- If there's more than one:
    - Select the parent based on NodeClass (OT, VT, DT, RT) **[proposed: 5]**
    - If there's more than one of the same NodeClass, order by Source BrowseName alphabetically, the first one is the parent.
- For every candidate parent that was not selected, create a *special* graph relationship that keeps the OPC UA reference name, marked as a secondary parent **[proposed: 6]**
- If no parent, proceed to step 5

## Step 5: No Match
- Attach object to root (`parentId: /`)

---

## Notes on proposed changes

1. **Subtypes count.** Companion specs add their own subtypes: `HasOrderedComponent`, ISA-95 `MadeUpOf…`, PackML `HasStopReason` (all `Aggregates`), and `HasNotifier` (`HasEventSource`). Each step should match a reference type *or any of its subtypes*.
   - *Question:* `HasProperty` is also an `Aggregates` subtype. Should Properties go through Step 1, or stay values of their owner (R2)?
2. **Folder tie-break.** Without it, BrowseName order decides between a machine and its `MachineryBuildingBlocks` folder. In our plant, PZ-405's Identification then goes under the folder, but FL-401's stays under the machine. It also puts the Syrup Room tanks under `Machines`, because "M" sorts before "S". A folder is a source whose type is `FolderType` or a subtype.
3. **Last tie-break.** BrowseNames repeat ("Identification", "Status"), so two candidates can still tie. Use the NodeId in `nsu=` form, since `ns=` indexes are server-local. For the same reason, sort BrowseNames by their name part only, not the namespace prefix.
4. **Step 2 candidates when Step 1 found a parent.** As written, a node with a Step 1 parent drops its Step 2 links. Example: Machine1 under ParentMachine loses its `Machines` and `DeviceSet` Organizes links. Making them secondary-parent relationships keeps them.
   - Steps 3 and 4 stay fallbacks only. The notifier tree mostly repeats the object tree, so its edges would duplicate the parent or add `Server` noise. Only types are `HasSubType` targets, and Steps 1–3 never apply to them.
   - Skip a secondary-parent relationship whose source is already the parent. Two references between the same pair, such as `HasComponent` + `HasNotifier`, would otherwise produce a redundant edge.
5. **Step 4 NodeClasses.** Only types are sources of `HasSubType`, so `(O, V)` can never match. A type also has only one supertype, so the "more than one" branch shouldn't occur.
6. **Keep the OPC UA reference name.** A single `SecondaryParent` name throws away which reference it was (`Organizes`, `HasAddIn`, …). Instead, keep the OPC UA name and mark it secondary in two ways:
   - **Inline:** extend the namespace prefix, `UA:OrganizedBy` → `UA-parent:OrganizedBy`. Parse by splitting at the first `:`; a prefix ending in `-parent` is a secondary path.
   - **Metadata:** on the RelationshipType, `hierarchyRole: secondaryParent` / `secondaryChild` and `opcuaRelationship: UA:OrganizedBy`, so clients don't have to parse the name.


**Not covered by the steps (for discussion):**
- **Symmetric hierarchical references** (DI `ConnectsTo`) aren't in any step, so they never give a parent. We think that's right; please confirm.
- **`Organizes` loops.** `Organizes` can form loops, which `HasChild` references can't. If parents form a cycle, which one breaks it?
- **`Server` (i=2253).** In the Mixed Example diagram, `Server` → `HasNotifier` → `Machine1` wins Step 3 only if nothing earlier applies. Should `Server` ever be a candidate?

**NodeClass abbreviations:**
- **OT**: ObjectType
- **VT**: VariableType
- **DT**: DataType
- **RT**: ReferenceType
- **V**: Variable
- **M**: Method
- **O**: Object
