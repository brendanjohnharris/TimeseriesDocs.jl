```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using MoreMaps
using Dagger  # Need to load Dagger to trigger the extension
```

# Combinations of inputs

If you give `map` two vectors, it normally pairs `x[1]` with `y[1]`, `x[2]` with `y[2]`, and so on.

```@example MoreMaps
using MoreMaps
x = 1:3
y = 4:6
map(tuple, Chart(), x, y)
```

To pair each value of `x` with every value of `y`, set `expansion` to `Iterators.product`.

```@example MoreMaps
C = Chart(expansion = Iterators.product)
map(tuple, C, x, y)
```

The three pairs from the first example now lie on the diagonal of a matrix.
Each vector in the product adds one dimension to the result and each matrix adds two.

!!! note
    With an expansion, even tuple and named tuple inputs give you an array.
    MoreMaps versions 0.3.0 to 0.4.1 could silently drop results beyond the length of the first tuple.

## Parameter sweeps

Suppose we want to run a calculation for three values of `α` and three values of `β`.
Let's distribute the nine calls over [several threads](backends.md#Threaded).

```@example MoreMaps
alphas = [0.1, 0.5, 1.0]
betas = [1, 2, 3]
C = Chart(Threaded(), Iterators.product)
results = map(C, alphas, betas) do α, β
    sum(α * sin(x) + β * cos(x) for x in 1:100)
end
```

`results[i, j]` is the sum for `alphas[i]` and `betas[j]`.

## Dimension sweeps

We can also keep the parameter values as labels.
To do this, pass each input as a dimension from `DimensionalData`.

```@example MoreMaps
using DimensionalData
C = Chart(Iterators.product)
map(+, C, X(x), Y(y))
```

If you leave `y` as a plain range, the matrix loses its labels.
You can use a single dimension without an expansion as well, e.g. `map(sqrt, Chart(), X(x))`.

## Other combinations

An expansion is a function that takes all the inputs and returns an iterator of argument tuples.
Each tuple gives one call and must have the same number of entries as the others.
For example, `zip` pairs entries up to the end of the shorter vector.

```@example MoreMaps
map(tuple, Chart(zip), x, 4:5)
```

The number of arguments per call can differ from the number of inputs.
Here's a custom expansion that makes pairs from a single vector.

```@example MoreMaps
all_pairs(x) = Iterators.product(x, x)
map(+, Chart(all_pairs), [1, 2])
```

## Nested arrays

With a vector of vectors, the product pairs the inner vectors.

```@example MoreMaps
x = [[1, 2], [3, 4]]
y = [[5, 6], [7, 8]]
C = Chart(expansion = Iterators.product)
map(+, C, x, y)
```

If you set a [leaf type](leaf.md), the expansion is applied at each level down to the leaves.
Let's look at the first pair of vectors, `[1, 2]` and `[5, 6]`.

```@example MoreMaps
C = Chart(leaf = Union{}, expansion = Iterators.product)
sums = map(+, C, x, y)
sums[1, 1]
```

The two sums we had before, 6 and 8, are on the diagonal again.
