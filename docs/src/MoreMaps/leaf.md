```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using MoreMaps
using Dagger  # Need to load Dagger to trigger the extension
using Test
```

# Nested arrays

If you map over a nested array, such as a vector of vectors, the keyword `leaf` decides what your function
receives: the inner vectors, or the individual numbers.

```@example MoreMaps
using MoreMaps
x = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
map(sum, Chart(), x)                       # receives each inner vector
map(x -> x^2, Chart(leaf = Union{}), x)    # receives each number
```

`leaf` is one of the settings that a `Chart` holds. Without this setting, the last line throws an error,
since the function then receives whole vectors, as with Julia's own `map`.

The parts that your function receives are called leaves: `map` goes down through the nested arrays, and
stops at each leaf.

| Your function receives | Set `leaf` to |
|:---|:---|
| each innermost element, such as a number | `Union{}` |
| each part of a given type, such as a vector of integers | the type, such as `Vector{Int}` |
| each element of the outer array | `MoreMaps.All`, the default |

## Innermost elements

To reach the innermost elements, however deep they are, set `leaf = Union{}`. Here, `round` receives each
number in two vectors of two ranges:

```@example MoreMaps
data = [
    [1.0:0.5:3.0, 4.0:0.5:6.0],
    [7.0:0.5:9.0, 10.0:0.5:12.0]
]
C = Chart(leaf = Union{})
map(round, C, data)
```

In Julia, `Union{}` is the type without any values. No array is of this type, so `map` never stops before
the innermost elements.

## Parts of a given type

To stop at a given type, set `leaf` to this type. Here, `sum` receives the ranges:

```@example MoreMaps
x = [[1:2, 3:4], [5:6, 7:8]]    # vectors of vectors of ranges
C = Chart(leaf = UnitRange{Int})
map(sum, C, x)
```

In the same data, `length` receives the inner vectors:

```@example MoreMaps
C = Chart(leaf = Vector{UnitRange{Int}})
map(length, C, x)
```

- Give the full, concrete type: `UnitRange{Int}`, not `UnitRange`. The element type of the output is
  inferred from the leaf type, and an incomplete type can give `Any`.
- If the input is a `Vector{Any}`, neither a given type nor `Union{}` works, since the nesting is read from
  the declared element types. Narrow the array first, with `identity.(x)`, which works if all inner arrays have
  the same type.

If the full type is long, get it with `eltype`. In `data`, from the example above, the ranges are two
levels down:

```@example MoreMaps
C = Chart(leaf = eltype(eltype(data)))    # the full type of the ranges
map(collect, C, data)
```

## Elements of the outer array

By default, `leaf` is `MoreMaps.All`: every element of the outer array is a leaf, whatever its type, as
with Julia's `map`. Here, `sum` receives each of the three ranges:

```@example MoreMaps
x = [1:3, 4:6, 7:9]
C = Chart(leaf = MoreMaps.All)    # same as Chart()
map(sum, C, x)
```

In `data`, which is nested more deeply, `length` receives the two vectors, each with two ranges:

```@example MoreMaps
map(length, C, data)
```

## Several nested inputs

If you pass several inputs, the leaves are found in the first input, and the elements at the same
positions are taken from the others:

```@example MoreMaps
x = [[1, 2], [3, 4]]
y = [[5, 6], [7, 8]]

C = Chart(leaf = Vector{Int})
map(+, C, x, y)
```

If the inputs hold different types, set a leaf type that covers them all, such as `Vector{<:Real}`. The
result can then be a `Vector{Any}`, which you narrow with `identity.(result)`.

The type of the output is inferred as if every input held the leaf type and no other. With
`leaf = Vector{Int}` and a `y` that holds `Vector{Float64}`s, `map` therefore throws an `InexactError`, or
converts the sums to `Int` if they are whole numbers.

## Type stability

Code runs faster if Julia can infer the type of each result from the types of the inputs; such code is
called type stable. With a concrete leaf type, such as `Float64`, `map` is type stable. The macro
`@inferred` checks a call, and throws an error if the type cannot be inferred:

```@example MoreMaps
using Test: @inferred
x = randn(10)
C = Chart(leaf = Float64)
@inferred map(sqrt ∘ abs, C, x)
```

`Union{}` works at any depth, but the call may not be type stable:

```@example MoreMaps
x = [[1.0, 2.0], [3.0, 4.0]]
C = Chart(leaf = Union{})
map(x -> x^2, C, x)
```

If speed matters, set a concrete type instead, here `leaf = Float64`.
