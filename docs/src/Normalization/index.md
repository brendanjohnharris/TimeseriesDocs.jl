

```@setup Normalization
using Normalization
using CairoMakie

function normviz(x, y)
    lo, hi = extrema([x y])
    pad = 0.05 * (hi - lo)
    _limits = (lo - pad, hi + pad)
    limits = (_limits, _limits)

    fig = Figure(; size=(600, 525))
    ax1 = Axis(fig[1, 1]; limits = (_limits, (0, nothing)))
    ax2 = Axis(fig[2, 1]; limits, xlabel="Input", ylabel="Output")
    ax3 = Axis(fig[2, 2]; limits = ((0, nothing), _limits))
    scatter!(ax2, x, y; markersize=10, color=(:black, 0.5))
    density!(ax1, x; color=(:black, 0.5), strokewidth=0.5)
    density!(ax3, y; direction=:y, color=(:black, 0.5), strokewidth=0.5)

    hidedecorations!(ax1)
    hidedecorations!(ax3)
    hidespines!(ax1)
    hidespines!(ax3)

    colsize!(fig.layout, 1, Relative(2 / 3))
    rowsize!(fig.layout, 1, Relative(1 / 3))
    colgap!(fig.layout, 0)
    rowgap!(fig.layout, 0)

    return fig
end
```

# [Normalization.jl](https://www.github.com/brendanjohnharris/Normalization.jl)

`Normalization` rescales an array along any combination of its dimensions, for example to z-scores or to
the range from 0 to 1. The parameters, such as the mean, are kept, so you can undo the normalization later,
or apply it to new data.

## Installation

```julia
using Pkg
Pkg.add("Normalization")
using Normalization, Statistics     # mean and std are used below
```

`using TimeseriesTools` also loads `Normalization`, but not `Statistics`.

## Normalizing an array

A z-score is a value minus the mean, divided by the standard deviation. This example turns each column of a
matrix into z-scores, and then recovers the original values:

```julia
X = randn(100, 10)               # one variable per column
N = fit(ZScore, X; dims = 1)     # mean and standard deviation per column
Y = normalize(X, N)              # mean 0 and standard deviation 1
Z = denormalize(Y, N)
Z ≈ X                            # true
```

`N` holds the parameters that `fit` computes. If you do not need them later, normalize in one step:

```julia
Y = normalize(X, ZScore; dims = 1)
```

`normalize` and `denormalize` return a new array. `normalize!(X, N)` and `denormalize!(Y, N)` overwrite the
array instead.

### New data

A fitted normalization also applies to other data. For example, normalize a test set with the parameters
of the training set:

```julia
train, test = X[1:80, :], X[81:end, :]
N = fit(ZScore, train; dims = 1)
normalize(train, N), normalize(test, N)
```

### Choice of dimensions

`dims` lists the dimensions that share one set of parameters:

| `dims` | Parameters |
|:---|:---|
| `nothing` (default) | one set for the whole array |
| `1` | one set per column of a matrix, for one channel or feature per column |
| `[1, 2]` | one set per slice `X[:, :, i]` of a three-dimensional array |

This example normalizes each slice of a three-dimensional array:

```julia
X = rand(100, 100, 10)
N = fit(ZScore, X; dims = [1, 2])
normalize!(X, N)
all(std(X; dims = [1, 2]) .≈ 1)     # true
```

For a labeled array, get the number of a dimension from its name: `dims = dimnum(X, 𝑡)`.

### Number types

- The output takes the element type of `X`. The parameters do too, unless you set another type:
  `fit(ZScore{Float32}, X)`.
- An array of integers cannot hold the normalized values, so convert it first:
  `normalize(float.(X), ZScore)`.

## Methods

To use another method, write its name in place of `ZScore`:

| Method | Output | Invertible |
|:---|:---|:---|
| `ZScore` | mean 0 and standard deviation 1 | yes |
| `Sigmoid` | between 0 and 1: a sigmoid function of the z-score | yes |
| `MinMax` | from 0 (the minimum) to 1 (the maximum) | yes |
| `MinMaxClip` | as `MinMax`, with values outside the fitted range clipped to 0 or 1 | no |
| `Center` | mean 0 | yes |
| `UnitEnergy` | sum of squares 1 (unit energy) | yes |
| `UnitPower` | mean of squares 1 (unit average power) | yes |
| `HalfZScore` | minimum 0, and the standard deviation of a half-normal distribution | yes |
| `OutlierSuppress` | clipped at 5 standard deviations from the mean | no |

- If all values are equal, as in a flat channel, the range and the standard deviation are zero. `ZScore`,
  `Sigmoid`, `MinMax`, and `HalfZScore` then return only `NaN`, and `MinMaxClip` returns 1/2. New data,
  normalized with the same parameters, can become `Inf`.
- `MinMaxClip` and `OutlierSuppress` clip values, so they are not invertible, and `denormalize` throws an
  error.

The tabs show the formula and an example of each method. Each figure shows the output against the input,
with the distribution of both.

:::tabs

== ZScore

Subtracts the mean, and divides by the standard deviation. Also called standardization.

$$\frac{x - \mu}{\sigma}$$

```@example Normalization
x = 1.5 .* randn(100) .+ 0.5
N = fit(ZScore, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== Sigmoid

Maps to the interval ``(0, 1)`` with a sigmoid function.

$$\left[1 + \exp(-\frac{x-\mu}{\sigma})\right]^{-1}$$

```@example Normalization
x = 1.25 .* randn(100) .+ 1.0
N = fit(Sigmoid, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== MinMax

Scales to the unit interval ``[0, 1]``.

$$\frac{x - \inf{x}}{\sup{x} - \inf{x}}$$

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(MinMax, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== MinMaxClip

As `MinMax`, but clips values outside the fitted range to ``[0, 1]``, and maps a constant input to ``1/2``
instead of `NaN`.

$$\min\left(\max\left(\frac{x - \inf{x}}{\sup{x} - \inf{x}}, 0\right), 1\right)$$

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(MinMaxClip, x[1:50])     # the range of the first half
y = normalize(x, N)              # clips values outside that range
normviz(x, y) # hide
```

== Center

Subtracts the mean.

$$x - \mu$$

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(Center, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== UnitEnergy

Scales to unit energy.

$$\frac{x}{\sqrt{\sum x^2 \cdot \Delta t}}$$

For a plain array, ``\Delta t = 1``. For a time series, see [Labeled arrays](#Labeled-arrays).

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(UnitEnergy, x)
y = normalize(x, N)
normviz(x, y) # hide
```


== UnitPower

Scales to unit average power.

$$\frac{x}{\sqrt{\langle x^2 \rangle}}$$

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(UnitPower, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== HalfZScore

Subtracts the minimum, and scales to the standard deviation of a standard half-normal distribution.

$$\sqrt{1-2/\pi} \cdot \frac{x - \inf{x}}{\sigma}$$

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(HalfZScore, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== OutlierSuppress

Clips values outside of $\mu \pm 5\sigma$.

$$\max(\min(x, \mu + 5\sigma), \mu - 5\sigma)$$

An outlier also increases ``\sigma``, so the value 20 in this example is clipped to about 11.

```@example Normalization
x = randn(100)
x[end] = 20.0
N = fit(OutlierSuppress, x)
y = normalize(x, N)
normviz(x, y) # hide
```

:::

## Missing values and outliers

If the data contain `NaN` values or outliers, wrap the method in a modifier, which changes how the
parameters are computed:

| Modifier | Parameters | Methods |
|:---|:---|:---|
| `NaNSafe` | from the values that are not `NaN` | all except `UnitEnergy` |
| `Robust` | from the median and the interquartile range | `ZScore`, `Sigmoid`, `Center`, `OutlierSuppress` |
| `Mixed` | as `Robust`, or from the mean and standard deviation if the interquartile range is 0 | the same four |

Write the method in braces after the modifier. You can use the result wherever you can use a method:

```julia
N = fit(NaNSafe{ZScore}, X; dims = 1)
Y = normalize(X, Robust{ZScore})
```

### NaN values

One `NaN` in the input makes the parameters `NaN`, and most methods then return `NaN` for every value that
shares those parameters. With `NaNSafe`, each `NaN` stays in place, and the other values are normalized.

- `MinMaxClip` is an exception: if all other values are equal, `NaNSafe{MinMaxClip}` returns 0 for a `NaN`.
- If a column holds nothing but `NaN`, leave it out first. `NaNSafe` throws an error for such a column with
  `MinMax`, `MinMaxClip`, `HalfZScore`, and `Robust`.
- `missing` values are not handled. Convert them first, with `coalesce.(X, NaN)`.
- `nansafe` makes a statistic ignore `NaN`s: `nansafe(mean)([1.0, NaN, 3.0])` returns `2.0`.

### Outliers

`Robust` replaces the mean with the median, and the standard deviation with `iqr / 1.35`, so that outliers
have less influence. Here, `iqr` is the interquartile range: the width of the middle half of the values.

- `Robust` and `Mixed` work only with the four methods that use the mean: `ZScore`, `Sigmoid`, `Center`, and
  `OutlierSuppress`. With any other method, they throw a `MethodError`.
- In version 0.9.3, `Robust` and `Mixed` throw a `MethodError` for `Float32` data, except with `Center`. Convert
  the data first, with `Float64.(X)`.
- Makie exports a different `Mixed`. If both packages are loaded, write `Normalization.Mixed`.

### Combined modifiers

You can nest modifiers, but `NaNSafe` must be the outer one. The input of this example has an outlier and a
`NaN`:

```@example Normalization
using Statistics
x = randn(200)
x[1] = 50.0
x[2] = NaN
N = fit(NaNSafe{Robust{ZScore}}, x)
y = normalize(x, N)
(median(filter(!isnan, y)), count(isnan, y))
```

The output has a median of 0, and one `NaN` as before. With `fit(ZScore, x)`, both parameters would be
`NaN`.

To fit a nested normalization again, call `fit`, since `fit!` throws an error.

## Extensions

An extension is a part of a package that Julia loads together with another package. `Normalization` has
three, for more kinds of input.

### Labeled arrays

With `DimensionalData` loaded, `UnitEnergy` takes the sampling period into account if the input is a
regularly sampled labeled array (`DimArray`), such as a `TimeseriesTools` series. The energy is then
``\sum x^2 \Delta t`` instead of ``\sum x^2``.

- For a matrix over time and variable, normalize along time with `dims = 1`. The default `dims` ignores the
  sampling period.
- In version 0.9.3, `UnitEnergy` throws an error for a regularly sampled labeled array if any value is
  negative, or if the times have units and the values have none. Scale the series yourself:
  `x ./ sqrt.(sum(abs2, x; dims = 1) .* samplingperiod(x))`.

### Units

With `Unitful` loaded, you can fit and normalize an array of at least five values with units (the type
`Quantity`). The parameters take the units of the data. The output takes the units of the formula: none for
`ZScore`, and the units of the data for `Center`.

- Use `normalize` rather than `normalize!`, which cannot write a result without units into an array with
  units.
- Strip the units first, with `ustrip.(X)`, for these three combinations:
    - `HalfZScore`
    - `denormalize` with `Center`
    - `NaNSafe` directly around `ZScore`, `Sigmoid`, or `OutlierSuppress`

### Data frames

With `DataFrames` loaded, `fit`, `normalize`, `denormalize`, and their in-place forms accept a `DataFrame`,
and treat it as a matrix. Pass `dims = 1` to normalize each column:

```julia
using DataFrames
df = DataFrame(height = 170 .+ 10randn(50), mass = 70 .+ 9randn(50))
N = fit(ZScore, df; dims = 1)
normalize!(df, N)
```

- For a data frame, `normalize!` needs a fitted normalization, not a type such as `ZScore`.
- The parameters belong to the positions of the columns, not to their names. Give new data the same order of
  columns.

## Types and instances

Each method is a type, and a subtype of `AbstractNormalization`. The type defines the formula, and how its
parameters are computed. `fit` returns an instance, which holds the parameters for one array:

```julia
X = randn(100, 10)
N = fit(ZScore, X)
N isa AbstractNormalization && N isa ZScore     # true
```

`fit` and `normalize` accept both a type and an instance. A type keeps the code short, and an instance can
be updated in place, which is faster. You can also make an instance without parameters, and fit it in
place:

```julia
N = ZScore{Float64}(; dims = 2)
!isfit(N)                           # true: no parameters yet

fit!(N, X; dims = 1)                # computes the parameters, sets dims
Normalization.dims(N) == 1          # true
```

- The element type is required here, and must match the data: `ZScore{eltype(X)}(; dims = 1)`.
- A modifier is a subtype of `AbstractModifier`. For a modified method, `NaNSafe{ZScore}` leaves the element
  type open (`Any`), and `NaNSafe{ZScore{Float64}}` sets it to `Float64`.

### Properties

These functions return the parts of a normalization `N`:

| Function | Returns |
|:---|:---|
| `params(N)` | the parameters, as a tuple of arrays with size 1 along `dims` |
| `isfit(N)` | whether the parameters have been computed |
| `eltype(N)` | the element type of the parameters |
| `Normalization.dims(N)` | the dimensions that share one set of parameters |
| `Normalization.estimators(N)` | the functions that compute the parameters: `(mean, std)` for `ZScore` |
| `Normalization.forward(N)` | the formula, as a function of the parameters |
| `Normalization.inverse(N)` | the inverse formula, as a function of the parameters |

- For a 100 × 10 matrix fitted with `dims = 1`, `params(N)` has arrays of size `(1, 10)`.
- `forward` and `inverse` take the parameters first, and then the value:
  `Normalization.forward(ZScore)(1.0, 2.0)(5.0)` is `2.0`, and
  `Normalization.inverse(ZScore)(1.0, 2.0)(2.0)` is `5.0`.
- `params` and `Normalization.dims` need an instance. The other functions also accept a type.
- `dims`, `estimators`, `forward`, and `inverse` are not exported, so write the `Normalization.` prefix.
