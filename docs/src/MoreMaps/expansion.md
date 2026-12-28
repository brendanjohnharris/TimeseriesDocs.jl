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

The inputs can also be tuples or named tuples. The result is still an array, with one entry per combination.
Versions 0.3.0 to 0.4.1 of `MoreMaps` cut the result to the length of the first input, without an error.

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
inputs, and returns an iterator of tuples. Each tuple holds the arguments for one call. This expansion pairs
the inputs with `zip`:

```@example MoreMaps
zip_expansion(inputs...) = zip(inputs...)

x = 1:5
y = 6:10

C = Chart(zip_expansion)
map(tuple, C, x, y)
```

A call can have more or fewer arguments than there are inputs. Here, one input gives all pairs of its
elements:

```@example MoreMaps
all_pairs(x) = Iterators.product(x, x)
map(+, Chart(all_pairs), [1, 2])
```

## Nested arrays

By default, an expansion combines the elements of the outer arrays. Here, the function receives two inner
vectors at a time:

```@example MoreMaps
x = [[1, 2], [3, 4]]
y = [[5, 6], [7, 8]]

C = Chart(expansion = Iterators.product)
map((a, b) -> a .+ b, C, x, y)
```

To go further down, set the [leaf type](leaf.md), which decides what your function receives from a nested
array. The inputs are then combined at each level. With `leaf = Union{}`, the function receives two numbers
at a time:

```@example MoreMaps
C = Chart(leaf = Union{}, expansion = Iterators.product)
map(+, C, x, y)
```

The result has one entry per pair of inner vectors. Each entry is a matrix with all sums of their numbers.
