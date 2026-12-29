```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using MoreMaps
using Dagger  # Need to load Dagger to trigger the extension
using Test
```

# Nested arrays

When you map a function over a nested array, at what level should it be called?
Let's take a vector containing two groups of ranges and apply `length` to it.

```@example MoreMaps
using MoreMaps
x = [[1:2, 3:5], [6:9]]
map(length, Chart(), x)
```

We get 2 and 1, the number of ranges in each group.
By default, each element of the outer vector is a *leaf*, i.e. an argument to our function.
You can set this explicitly with `Chart(leaf = MoreMaps.All)`.

## Parts of a given type

What if we wanted the length of each range?
We can tell `map` to keep going until it finds a `UnitRange{Int}`.

```@example MoreMaps
C = Chart(leaf = UnitRange{Int})
map(length, C, x)
```

Now the result has the same two groups as `x`.
You can also get the leaf type from the data. Here the ranges are two levels down.

```@example MoreMaps
C = Chart(leaf = eltype(eltype(x)))
map(sum, C, x)
```

## Innermost elements

Use `Union{}` to go all the way down to the numbers.
Since no array matches this type, `map` keeps descending as long as it finds another array.

```@example MoreMaps
map(n -> n^2, Chart(leaf = Union{}), x)
```

!!! note
    `MoreMaps` uses the declared element types to allocate the result.
    If your nested data is stored in a `Vector{Any}`, even `leaf = Union{}` can fail.
    Try `identity.(x)` first if all the inner arrays have the same type.

## Several nested inputs

With several inputs, the first one determines where the leaves are.
`map` takes the values at the same positions in the other inputs, even if their types differ.

```@example MoreMaps
x = [[1, 2], [3, 4]]
y = [[1.5, 2.5], [3.5, 4.5]]
map(+, Chart(leaf = Int), x, y)
```

Notice that the sums are floating-point numbers.
Before [MoreMaps 0.4.2](changelog.md), `map` tried to store these results as integers and could throw an `InexactError`.

## Type inference

A concrete leaf type like `UnitRange{Int}` helps Julia infer the result type.
Using `UnitRange` alone can give you an array of `Any`.
You can check inference with `@inferred` from `Test`.

```@example MoreMaps
using Test: @inferred
x = randn(10)
C = Chart(leaf = Float64)
@inferred map(sqrt ∘ abs, C, x)
```

Julia 1.12 and later can also infer result types with `Union{}` for nested arrays.
On earlier versions try a concrete type, e.g. `leaf = Int` in the example with the ranges.
