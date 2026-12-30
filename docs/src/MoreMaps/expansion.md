```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using MoreMaps
using Dagger  # Need to load Dagger to trigger the extension
```

# Combinations of inputs

By default, `map` pairs elements at the same index in two vectors.

```@example MoreMaps
using MoreMaps
x = 1:3
y = 4:6
map(tuple, Chart(), x, y)
```

An *expansion* specifies which combinations of elements to pass to the function.
Use `Iterators.product` for all pairs, including those with different indices.

```@example MoreMaps
C = Chart(expansion = Iterators.product)
map(tuple, C, x, y)
```

The original three pairs lie on the diagonal of the matrix.
Each vector in the product contributes one dimension to the result and each matrix contributes two.

With an expansion, tuple and named tuple inputs also give an array.
Use [MoreMaps 0.4.2](changelog.md) or later for these inputs, for [calls with a different number of arguments than inputs](#Other-combinations), and for [expansions of nested arrays](#Nested-arrays).
Versions 0.3.0 to 0.4.1 could silently drop results after the last index of the first tuple.

## Parameter sweeps

For a calculation with two parameters, the product gives one result for each combination of parameter values.
Here we distribute the nine combinations over [several threads](backends.md#Threaded).

```@example MoreMaps
alphas = [0.1, 0.5, 1.0]
betas = [1, 2, 3]
C = Chart(Threaded(), Iterators.product)
response(α, β) = sum(α * sin(x) + β * cos(x) for x in 1:100)
results = map(response, C, alphas, betas)
```

Each row corresponds to a value of `α` and each column to a value of `β`.

## Dimension sweeps

To keep the parameter values as labels, pass both inputs as dimensions from `DimensionalData`.

```@example MoreMaps
using DimensionalData
labeled = map(response, C, X(alphas), Y(betas))
labeled[X = At(0.5), Y = At(2)]
```

The label pair `(0.5, 2)` selects the middle entry of `labeled`.
If you leave either input as a plain vector, the matrix loses its labels.
For one labeled dimension, no expansion is necessary, as in `map(sqrt, Chart(), X(x))`.

## Other combinations

An expansion takes all the inputs and returns an iterator of tuples.
Each tuple contains the arguments for one call.
For example, `zip` pairs elements in order until the shorter input runs out.

```@example MoreMaps
map(tuple, Chart(zip), x, 4:5)
```

The number of arguments per call can differ from the number of inputs.
A single vector suffices to form all pairs of its own elements.

```@example MoreMaps
all_pairs(x) = Iterators.product(x, x)
map(+, Chart(all_pairs), [1, 2])
```

## Nested arrays

With two vectors of vectors, the default [leaf type](leaf.md) gives one sum for each pair of inner vectors.

```@example MoreMaps
x = [[1, 2], [3, 4]]
y = [[5, 6], [7, 8]]
C = Chart(expansion = Iterators.product)
map(+, C, x, y)
```

The first entry is the vector sum of `[1, 2]` and `[5, 6]`.
To form all pairs of numbers within each pair of vectors, set `leaf = Union{}`.

```@example MoreMaps
C = Chart(leaf = Union{}, expansion = Iterators.product)
sums = map(+, C, x, y)
sums[1, 1]
```

Each entry is now a matrix. Its diagonal gives the sum of the two vectors, as in the previous example.
