```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using MoreMaps
using Dagger  # Need to load Dagger to trigger the extension
```

# Combinations of inputs

To call a function for every combination of several inputs, for example of two parameters, set the keyword
`expansion`. By default, the inputs are paired element by element, as with Julia's own `map`:

```@example MoreMaps
using MoreMaps
x = 1:3
y = 4:6
map(tuple, Chart(), x, y)    # three pairs
```

To get all nine combinations, set `expansion` to `Iterators.product` in the `Chart`, which holds the
settings of the map:

```@example MoreMaps
C = Chart(expansion = Iterators.product)
map(tuple, C, x, y)
```

`Iterators.product` is part of Julia, and gives all combinations of its inputs (the Cartesian product).
The inputs are expanded to these combinations before the map starts, hence the name of the keyword. The
result has one row per element of `x` and one column per element of `y`.

!!! warning "Expand arrays, not tuples"
    With tuples or named tuples, the result is cut to the length of the first input: `map(+, Chart(Iterators.product), (1, 2), (3, 4))` returns `(4, 5)`, two of the four sums. Write the inputs as arrays, or `collect` them first.

## Parameter sweeps

To run a computation for every combination of parameters, put the values of each parameter in an array.
Here, the nine runs share several threads, and a logger prints the progress:

```@example MoreMaps
alphas = [0.1, 0.5, 1.0]
betas = [1, 2, 3]

C = Chart(Threaded(), LogLogger(5), Iterators.product)

results = map(C, alphas, betas) do α, β
    sum(α * sin(x) + β * cos(x) for x in 1:100)    # your computation
end
```

`results[i, j]` belongs to `alphas[i]` and `betas[j]`.

## Dimension sweeps

To label the result with the parameters, pass the inputs as dimensions from `DimensionalData`:

```@example MoreMaps
using DimensionalData
x = X(1:3)
y = Y(4:6)
C = Chart(Iterators.product)
map(+, C, x, y)
```

- Every input must be a dimension. If one is a plain vector, the result is a plain matrix without labels.
  Wrap the vector in a dimension, as in `Y([4, 5, 6])`.
- Dimensions can also be mapped without an expansion. For example, `map(sqrt, Chart(), X(1:3))` returns a
  vector that is labeled with `X`.

## Grids

To evaluate a function on a grid, pass the positions along each axis:

```@example MoreMaps
x = range(-1, 1, length = 20)
y = range(-1, 1, length = 20)

C = Chart(Threaded(), Iterators.product)
map((x, y) -> x^2 + y^2, C, x, y)
```

## More than two inputs

You can pass any number of inputs. Each vector adds one dimension to the result, and each matrix adds two:

```@example MoreMaps
x = 1:2
y = 3:4
z = 5:6

C = Chart(expansion = Iterators.product)
map((a, b, c) -> a + b + c, C, x, y, z)
```

## Other combinations

To choose the combinations yourself, pass your own function as the expansion. The function receives all
inputs, and returns an iterator of tuples, each with one element per input. This expansion pairs the inputs
with `zip`:

```@example MoreMaps
zip_expansion(inputs...) = zip(inputs...)

x = 1:5
y = 6:10

C = Chart(zip_expansion)
map(tuple, C, x, y)
```

The iterator is traversed once per input. If your iterator can be used only once, let the function return
`collect(iterator)`.

## Nested arrays

An expansion combines the elements of the outer arrays. Here, the function receives two inner vectors at a
time:

```@example MoreMaps
x = [[1, 2], [3, 4]]
y = [[5, 6], [7, 8]]

C = Chart(leaf = MoreMaps.All, expansion = Iterators.product)
map((a, b) -> length(a) + length(b), C, x, y)
```

You can also set the [leaf type](leaf.md), which decides what your function receives from a nested array.
With an expansion, the leaf type must be the type of the elements of the outer arrays, here `Vector{Int}`:

```@example MoreMaps
C = Chart(leaf = Vector{Int}, expansion = Iterators.product)
map((a, b) -> a .+ b, C, x, y)
```

- If the inputs hold arrays of different types, such as `Vector{Int}` and `Vector{Float64}`, keep the default
  leaf type. Any other setting throws a `StackOverflowError`.
- Do not use `leaf = Union{}` with an expansion of nested arrays: the result can be wrong, without an error.
