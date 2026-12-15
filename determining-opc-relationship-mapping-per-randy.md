# Choosing a Parent

## Step 1: Enumerate sources of `Aggregate` relationships into a given node
    - eg: HasComponent, HasAddIn
If there's one and only one aggregate into that node, that is the parent
If there's more than one:
    - Select the parent based on NodeClass (OT, VT, DT, RT, V, M, O, V)
    - If there's more than one of the same NodeClass, order by Source BrowseName alphabetically, the first one is the parent.
For every candidate parent that was not selected, create a *special* graph relationship `SecondaryParent`
If no parent found, proceed to step 2

## Step 2: Enumerate sources of `Organize` relationships into a given node
    - eg: Organizes
If there's one and only one, that is the parent
If there's more than one:
 - Select the parent based on NodeClass (OT, VT, DT, RT, V, M, O, V)
    - If there's more than one of the same NodeClass, order by Source BrowseName alphabetically, the first one is the parent.
For every candidate parent that was not selected, create a *special* graph relationship `SecondaryParent`
If no parent, proceed to step 3

## Step 3: Enumerate sources of `HasEventSource` relationships into a given node
    - eg: HasEventSource
If there's one and only one, that is the parent
If there's more than one:
 - Select the parent based on NodeClass (O, V)
    - If there's more than one of the same NodeClass, order by Source BrowseName alphabetically, the first one is the parent.
For every candidate parent that was not selected, create a *special* graph relationship `SecondaryParent`
If no parent, proceed to step 4

## Step 4: Enumerate sources of `HasSubType` relationships into a given node
    - eg: HasSubType
If there's one and only one, that is the parent
If there's more than one:
 - Select the parent based on NodeClass (O, V)
    - If there's more than one of the same NodeClass, order by Source BrowseName alphabetically, the first one is the parent.
For every candidate parent that was not selected, create a *special* graph relationship `SecondaryParent`
If no parent, proceed to step 5

## Step 5: No Match
Attach object to root