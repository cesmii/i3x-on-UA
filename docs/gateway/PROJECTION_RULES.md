# Proposed OPC UA → i3X projection rules (WG working notes)

*Rules as gathered in the WG (source: `i3x UA WG.txt`, user notes, 2026-12-01), each checked against both gateways on the Line 1 plant (cesmii 0.5.0, i3x2ua 1.19.0, observed 2026-12-01). Row ids (B2, C4b, …) point to `COMPARISON.md`.*

## Context from the same notes

**Initial Azure defaults** (filter levels):
1. Filter out the server root
2. Variables and object folders (all the tags and their hierarchy)
3. Also add Types
4. No filtering

**i3x2ua configuration:** define the browse root.

How the two gateways sit against those levels: cesmii is about level 3 (ns0 infrastructure `Server`, `Aliases`, `Locations` excluded; types projected). i3x2ua is closer to level 4: its tree shows `Server`, `Aliases` and `Locations` under its single `Objects` root (A4), and it publishes all discovered ObjectTypes and DataTypes (580, D4).

## The rules and where each gateway stands

### R1. A UA Variable projects to a simple, subscribable value
*Its metadata can store the UA definition. Variables automatically get elementIds (`BaseDataVariableType`).*

| cesmii | i3x2ua |
|---|---|
| **Matches.** Each DataVariable is a leaf with a scalar schema and its own elementId; the OPC UA definition is in `metadata.opcua`. | Each Variable gets an elementId, but its type is the DataType, with schema `oneOf [null, number, array]`, so no type has a scalar `schema.type` (D3). |

### R2. A Variable's Properties become i3X element Values or Compositional children, unless configured as metadata
*Any variable with a `PropertyType` definition is assumed to be a Property, unless a conf says otherwise*

| cesmii | i3x2ua |
|---|---|
| EngineeringUnits, EURange etc. currently go to the leaf's `metadata.opcua.properties` (168 variables). | Properties become separate objects; a reading with units is `isComposition: true` (B2, E7). |

**Discussed:** the rule covers Properties *of Variables* _and_ **Objects**. Such Properties become Values of the i3X Element when they are simple, or become composite children when they are Complex types .

### R3. HasComponent sub-variables get their own elementIds
*Does that cover all child Variables?*

| cesmii | i3x2ua |
|---|---|
| **Matches.** 9 variables here have component children (e.g. PA-DIM `FCV-301/SignalSet/Valve/ControlSignal`); the parent keeps its value and is a composition. | Same. |

**Almost all.** Two leftovers:
- a Variable of `PropertyType` under a HasComponent subtype (ISA-95 `HasISA95Attribute → EquipmentLevel`): cesmii treats it as a Property by its type;
- children reached by other hierarchical references (e.g. `Organizes` to a Variable).

Suggestion: word R2/R3 by **TypeDefinition** (`PropertyType` vs `BaseDataVariableType`), not by reference type.

### R4. Which UA references infer hierarchy
*Any subtype of HierarchicalReferences? Organizes (folders, allows loops)? HasChild (rigid, non-looping)?*

**HasChild-only would lose most of this plant's tree:**
- ISA-95 `MadeUpOfEquipment` subtypes `MadeUpOf` → `HierarchicalReferences`, **not** `HasChild`, so Enterprise → Site → Area → BL-301 would disappear;
- the PackML machines hang off their lines with `Organizes`, and `Objects` organizes every top-level folder.

| cesmii | i3x2ua |
|---|---|
| Any **non-symmetric** subtype of `HierarchicalReferences`; symmetric ones (DI `ConnectsTo`) become graph edges. Loops are safe: the crawl visits each node once (`gateway/src/ua/crawl.ts`). | Any `HierarchicalReferences` subtype, including symmetric `ConnectsTo` (C5). |

Once several paths count, the rule must also say **which path becomes the parent** (C3, C4, C4b): cesmii ranks non-folder over folder; i3x2ua ranks `Organizes > HasComponent > HasOrderedComponent`, which puts the ISA-95 machines under `Machines`.

### R5. At minimum, project data variables and all object instances (not just folders)
*Some model UDTs as StructureTypes, some as ObjectTypes.*

| cesmii | i3x2ua |
|---|---|
| **Matches.** All Objects and DataVariables: 959 elements, 501 of them Variables. Methods not projected (listed in metadata). | Those plus every Property and Method: 6,162 elements (1,120 asset, 4,926 property, 114 action, 2 eventSource). |

### R6. Children of StructureTypes: enumerate and decode StructureFields

**Neither gateway does this.** Both return a Structure as one value with the DataTypeDefinition field names (`StopReason` as `PackMLAlarmDataType`, `ProdProcessedCount` as `PackMLCountDataType[]`); 55 cesmii variables carry structure or array values.

Giving fields their own elements means **inventing elementIds** (fields have no NodeIds), and arrays of structures would need index-based ids. Part 5 Annex A expects a server that wants per-field access to model each field as a sub-variable, which R3 already covers. So the WG question is whether a gateway should **synthesize** what the server didn't model; if yes, an id scheme such as `<variableId>#<field>` is needed. cesmii's schema already lists one property per field, so adding it would be cheap.

## Questions for the WG

1. R2: do Object-owned Properties go in the value (nameplate as one object) or in metadata?
2. R2/R3: classify child Variables by TypeDefinition rather than by reference type?
3. R4: all non-symmetric HierarchicalReferences (not HasChild-only), plus a parent-selection rule for multi-path nodes?
4. R6: should a gateway synthesize per-field elements for Structures, and with what id scheme?
5. Azure levels: which level should a WG profile name as the default?
