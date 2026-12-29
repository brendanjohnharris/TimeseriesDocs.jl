```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using MoreMaps
using Dagger  # Need to load Dagger to trigger the extension
using Test
```

# Nested arrays

The `leaf` type specifies which elements of a nested array to pass to the mapped
function. By default `sum` receives a vector, whereas `leaf = Union{}` passes
individual numbers to the squaring function.

```@example MoreMaps
using MoreMaps
x = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
map(sum, Chart(), x)                       # receives each inner vector
map(x -> x^2, Chart(leaf = Union{}), x)    # receives each number
```

Without `leaf = Union{}`, the second call would try to square a vector.

## Innermost elements

Here `round` acts on each number in the four ranges.

```@example MoreMaps
data = [
    [1.0:0.5:3.0, 4.0:0.5:6.0],
    [7.0:0.5:9.0, 10.0:0.5:12.0]
]
C = Chart(leaf = Union{})
map(round, C, data)
```

Since no array has type `Union{}`, `map` descends through every level of nesting.

## Parts of a given type

With `leaf = UnitRange{Int}`, `sum` acts on each range.

```@example MoreMaps
x = [[1:2, 3:4], [5:6, 7:8]]    # vectors of vectors of ranges
C = Chart(leaf = UnitRange{Int})
map(sum, C, x)
```

One level up, `length` counts the ranges in each vector.

```@example MoreMaps
C = Chart(leaf = Vector{UnitRange{Int}})
map(length, C, x)
```

Use a concrete leaf type such as `UnitRange{Int}`, since with `UnitRange` Julia may
infer `Any` for the result of the mapped function. For a long type name, use `eltype`
once per level of nesting.

```@example MoreMaps
C = Chart(leaf = eltype(eltype(data)))    # the full type of the ranges
map(collect, C, data)
```

## Elements of the outer array

The default, `MoreMaps.All`, treats every element of the outer array as a leaf.

```@example MoreMaps
x = [1:3, 4:6, 7:9]
C = Chart(leaf = MoreMaps.All)    # same as Chart()
map(sum, C, x)
```

In `data`, the outer array contains two vectors of ranges.

```@example MoreMaps
map(length, C, data)
```

## Several nested inputs

`map` finds the leaves in the first input and uses the same positions in the other inputs.

```@example MoreMaps
x = [[1, 2], [3, 4]]
y = [[5, 6], [7, 8]]

C = Chart(leaf = Vector{Int})
map(+, C, x, y)
```

Only the leaves of `x` need to match `Vector{Int}`. If the vectors in `y` contain
`Float64` values, so do the sums. Before version 0.4.2, `map` converted whole sums to
`Int` and raised an `InexactError` for fractional sums.

## Type stability

`map` uses the declared element types to allocate the result. For nested arrays stored
in a `Vector{Any}`, neither a concrete leaf type nor `Union{}` works reliably.
If all the inner arrays have the same type, narrow the input with `identity.(x)`.

Use `@inferred` to check that Julia infers the type of the result.

```@example MoreMaps
using Test: @inferred
x = randn(10)
C = Chart(leaf = Float64)
@inferred map(sqrt ∘ abs, C, x)
```

Julia 1.12 and later can infer the result type here even with `leaf = Union{}`.

```@example MoreMaps
x = [[1.0, 2.0], [3.0, 4.0]]
C = Chart(leaf = Union{})
map(x -> x^2, C, x)
```

On earlier Julia versions, specify `leaf = Float64`.
