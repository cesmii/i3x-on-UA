# Initial Discussion

Initial Azure defaults:

- Level 1: Filter out the server root
- Level 2: Variables and object folders (all the tags and their hierarchy)
- Level 3: also add Types
- Level 4: No filtering

i3x2Ua configuration:
- Define the browse root

Rules?

The UA Projection of a UA Variable in i3X should be a simple subscribe-able value
	- Its metadata can store the UA definition
	- Variables automatically get element Ids
		- BaseDataVariableType

What about a VariableType that is a structure?
	- When you have a variable that has properties -- those should become i3X metadata
		- Any variable that has a PropertyType definition is assumed to be metadata
		- If they have HasComponent reference in UA, those get individual Element-Ids
	- Does that cover all Child Variables?

Right UA relationship to infer hierarchy
	- Any subtype of Hierarchical ReferenceType?
		- Organizes? Folders (allows for loops)
		- HasChild? Rigid non-looping hierarchy of the sub-type

When projecting an OPC UA address space, you really want to filter for data variables and all object instances (and not just FolderObjects) at a minimum as some folks model User Defined Types (UDTs) as StructureTypes in OPC UA and some model them as ObjectTypes.

When looking for children in StructureTypes, you need to enumerate and then decode StructureFields

# Refinement in Progress

R1. A UA Variable projects to a simple, subscribable value
 
Its metadata can store the UA definition. Variables automatically get elementIds (BaseDataVariableType).
 
cesmii
Currently matches. Each DataVariable is a leaf with a scalar schema and its own elementId; the OPC UA definition is in metadata.opcua.
i3x2ua
Does not match. Each Variable gets an elementId, but its type is the DataType, with schema oneOf [null, number, array], so no type has a scalar schema.type (D3).
 
R2. A Variable's Properties become i3X element Values or Compositional children, unless configured as metadata
 
Any variable with a PropertyType definition is assumed to be a Property, unless a conf says otherwise
 
cesmii
Does not match. EngineeringUnits, EURange etc. currently go to the leaf's metadata.opcua.properties (168 variables).            
i3x2ua
Does not match. Properties become separate objects; a reading with units is isComposition: true (B2, E7).
 
Discussed: the rule covers Properties of Variables and Objects. Such Properties become Values of the i3X Element when they are simple, or become composite children when they are Complex types .
 
R3. HasComponent sub-variables get their own elementIds
 
Does that cover all child Variables?
 
cesmii
Currently matches. 9 variables here have component children (e.g. PA-DIM FCV-301/SignalSet/Valve/ControlSignal); the parent keeps its value and is a composition.              
i3x2ua
Currently matches too.