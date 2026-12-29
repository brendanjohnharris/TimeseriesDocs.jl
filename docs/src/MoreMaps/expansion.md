```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using MoreMaps
using Dagger  # Need to load Dagger to trigger the extension
```

# Combinations of inputs

By default, `map` pairs the elements of `x` and `y` in order.

```@example MoreMaps
using MoreMaps
x = 1:3
y = 4:6
map(tuple, Chart(), x, y)    # three pairs
```

For all nine pairs, specify the Cartesian product as the expansion.

```@example MoreMaps
C = Chart(expansion = Iterators.product)
map(tuple, C, x, y)
```

The result has a row for each value of `x` and a column for each value of `y`.
For tuples and named tuples, an expansion also returns an array. Versions 0.3.0
to 0.4.1 silently truncated the result to the length of the first tuple.

## Parameter sweeps

Run the nine parameter combinations on several threads with progress messages.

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

To label the rows and columns with the parameter values, pass dimensions from `DimensionalData`.

```@example MoreMaps
using DimensionalData
x = X(1:3)
y = Y(4:6)
C = Chart(Iterators.product)
map(+, C, x, y)
```

If any input is a plain vector, the result loses the labels. Wrap each such vector
in a dimension, e.g., `Y([4, 5, 6])`. Without an expansion,
`map(sqrt, Chart(), X(1:3))` gives a vector labeled with `X`.

## More than two inputs

Each vector contributes one dimension to the product and each matrix contributes two.

```@example MoreMaps
x = 1:2
y = 3:4
z = 5:6

C = Chart(expansion = Iterators.product)
map((a, b, c) -> a + b + c, C, x, y, z)
```

## Other combinations

A custom expansion takes all the inputs and returns an iterator of tuples, one tuple of
arguments per call to the mapped function. For example, `zip` pairs elements in order.

```@example MoreMaps
zip_expansion(inputs...) = zip(inputs...)

x = 1:5
y = 6:10

C = Chart(zip_expansion)
map(tuple, C, x, y)
```

The number of arguments can differ from the number of inputs. Here a single vector
supplies both arguments to `+`.

```@example MoreMaps
all_pairs(x) = Iterators.product(x, x)
map(+, Chart(all_pairs), [1, 2])
```

## Nested arrays

With the default [leaf type](leaf.md), `Iterators.product` pairs the inner vectors.

```@example MoreMaps
x = [[1, 2], [3, 4]]
y = [[5, 6], [7, 8]]

C = Chart(expansion = Iterators.product)
map((a, b) -> a .+ b, C, x, y)
```

With `leaf = Union{}`, `map` also takes the product of the numbers within each pair of vectors.

```@example MoreMaps
C = Chart(leaf = Union{}, expansion = Iterators.product)
map(+, C, x, y)
```

Each entry of the result is now a matrix of pairwise sums.
