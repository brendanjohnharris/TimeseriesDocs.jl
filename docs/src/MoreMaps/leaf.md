```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using MoreMaps
using Dagger  # Need to load Dagger to trigger the extension
using Test
```

# Nested arrays

A *leaf* is the part of a nested array that the mapped function receives.
For example, `x` contains two groups of ranges. By default each group is a leaf, so `length` counts the ranges in each group.

```@example MoreMaps
using MoreMaps
x = [[1:2, 3:5], [6:9]]
map(length, Chart(), x)
```

The first group contains two ranges and the second contains one.
The default setting for this calculation is `leaf = MoreMaps.All`.

## Parts of a given type

To measure the length of each range, set the leaf type to `UnitRange{Int}`.

```@example MoreMaps
C = Chart(leaf = UnitRange{Int})
map(length, C, x)
```

The three lengths retain the grouping of the ranges in `x`.
For a long type name, you can obtain the leaf type from the array itself.
Here the ranges are two levels down, so we apply `eltype` twice before summing each range.

```@example MoreMaps
C = Chart(leaf = eltype(eltype(x)))
map(sum, C, x)
```

## Innermost elements

To square each number in each range, use `leaf = Union{}`.
No array has this type, so `map` descends through every level of nesting.

```@example MoreMaps
map(n -> n^2, Chart(leaf = Union{}), x)
```

`MoreMaps` uses the declared element types to allocate the result.
For a nested array stored as a `Vector{Any}`, even `leaf = Union{}` can fail.
If all the inner arrays have the same type, use `identity.(x)` to narrow the element type first.

## Several nested inputs

Only the first input determines the leaf positions.
In the following sum, `leaf = Int` selects the integers in `x`. Each integer is paired with the value at the same position in `y`.

```@example MoreMaps
x = [[1, 2], [3, 4]]
y = [[1.5, 2.5], [3.5, 4.5]]
map(+, Chart(leaf = Int), x, y)
```

The sums are floating-point numbers, since the second input contains fractions.
Before [MoreMaps 0.4.2](changelog.md), storing the sums as integers could cause an `InexactError`.

## Type inference

A concrete leaf type such as `UnitRange{Int}` helps Julia infer the result type.
With `UnitRange` alone the result can have element type `Any`.
Use `@inferred` from `Test` to check that the inferred type matches the type of the result.

```@example MoreMaps
using Test: @inferred
x = randn(10)
C = Chart(leaf = Float64)
@inferred map(sqrt ∘ abs, C, x)
```

For nested arrays with `leaf = Union{}`, type inference improved in Julia 1.12.
On earlier versions, specify a concrete type such as `Int` for the numbers in the ranges above.
