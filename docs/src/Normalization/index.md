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

`Normalization` fits a transformation along any combination of array dimensions. Keep the fitted
parameters to apply the same transformation to new data or to recover the original values when
the transformation is invertible.

## Installation

```julia
using Pkg
Pkg.add("Normalization")
using Normalization, Statistics     # mean and std are used below
```

[`TimeseriesTools`](../TimeseriesTools/index.md) re-exports `Normalization`. Load `Statistics`
separately for `mean` and `std`.

## Normalizing an array

To standardize each column of a matrix, fit `ZScore` along the first dimension.

```julia
X = randn(100, 10)               # one variable per column
N = fit(ZScore, X; dims = 1)     # mean and standard deviation per column
Y = normalize(X, N)              # mean 0 and standard deviation 1
Z = denormalize(Y, N)
Z ≈ X                            # true
```

Pass `ZScore` directly to `normalize` if you do not need the fitted parameters.

```julia
Y = normalize(X, ZScore; dims = 1)
```

Use `normalize!(X, N)` or `denormalize!(Y, N)` to overwrite the input array.

### New data

Standardize the training and test sets with the means and standard deviations of the
training set.

```julia
train, test = X[1:80, :], X[81:end, :]
N = fit(ZScore, train; dims = 1)
normalize(train, N), normalize(test, N)
```

### Choice of dimensions

By default, `fit` estimates one set of parameters for the whole array (`dims = nothing`).
Specify the dimensions over which to estimate each parameter. For example, `dims = [1, 2]`
standardizes each slice `X[:, :, i]` independently.

```julia
X = rand(100, 100, 10)
N = fit(ZScore, X; dims = [1, 2])
normalize!(X, N)
all(std(X; dims = [1, 2]) .≈ 1)     # true
```

For a labeled array, use `dims = dimnum(X, 𝑡)` to normalize along time.

### Number types

For a numeric array, `normalize` retains the element type of `X`, so convert integers first
with `normalize(float.(X), ZScore)`. The parameters default to the same type. To fit
`Float32` parameters, use `fit(ZScore{Float32}, X)`.

## Methods

`denormalize` raises an error for `MinMaxClip` and `OutlierSuppress`, since clipping loses
the original values beyond each threshold. The other methods are invertible.

For a constant input, `ZScore`, `Sigmoid`, `MinMax`, and `HalfZScore` give `NaN` since the
standard deviation and range are zero. Applying the fitted normalization to new data can
give `Inf`. `MinMaxClip` maps the constant to `0.5`.

Each plot shows normalized values against the input, with the input distribution above
and the output distribution on the right. In the formulas, ``\mu`` and ``\sigma`` denote
the sample mean and standard deviation.

:::tabs

== ZScore

$$\frac{x - \mu}{\sigma}$$

```@example Normalization
x = 1.5 .* randn(100) .+ 0.5
N = fit(ZScore, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== Sigmoid

$$\left[1 + \exp(-\frac{x-\mu}{\sigma})\right]^{-1}$$

```@example Normalization
x = 1.25 .* randn(100) .+ 1.0
N = fit(Sigmoid, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== MinMax

$$\frac{x - \inf{x}}{\sup{x} - \inf{x}}$$

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(MinMax, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== MinMaxClip

$$\min\left(\max\left(\frac{x - \inf{x}}{\sup{x} - \inf{x}}, 0\right), 1\right)$$

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(MinMaxClip, x[1:50])     # the range of the first half
y = normalize(x, N)              # clips values outside that range
normviz(x, y) # hide
```

== Center

$$x - \mu$$

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(Center, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== UnitEnergy

$$\frac{x}{\sqrt{\sum x^2 \cdot \Delta t}}$$

For a plain array, ``\Delta t = 1``. For a time series, see [Labeled arrays](#Labeled-arrays).

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(UnitEnergy, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== UnitPower

$$\frac{x}{\sqrt{\langle x^2 \rangle}}$$

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(UnitPower, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== HalfZScore

The normalized values have minimum zero and the standard deviation of a standard half-normal distribution.

$$\sqrt{1-2/\pi} \cdot \frac{x - \inf{x}}{\sigma}$$

```@example Normalization
x = 1.25 .* randn(100) .+ 0.5
N = fit(HalfZScore, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== OutlierSuppress

$$\max(\min(x, \mu + 5\sigma), \mu - 5\sigma)$$

The outlier at 20 raises the clipping threshold by increasing ``\sigma``.

```@example Normalization
x = randn(100)
x[end] = 20.0
N = fit(OutlierSuppress, x)
y = normalize(x, N)
normviz(x, y) # hide
```

:::

## Missing values and outliers

Modifiers change how `fit` estimates the parameters of a normalization.

```julia
N = fit(NaNSafe{ZScore}, X; dims = 1)
Y = normalize(X, Robust{ZScore})
```

### NaN values

A single `NaN` can affect a whole column, since every value in the column shares the
same parameters when `dims = 1`. `NaNSafe` ignores `NaN` values during fitting and leaves
each `NaN` in place in the output. Convert `missing` values first with `coalesce.(X, NaN)`.

`NaNSafe` works with all methods except `UnitEnergy`. Remove slices containing only `NaN` values
before fitting `MinMax`, `MinMaxClip`, `HalfZScore`, or a `Robust` normalization, since
these fits fail on empty slices. If all other values are equal, `NaNSafe{MinMaxClip}`
maps a `NaN` to zero.

For a single statistic, `nansafe(mean)([1.0, NaN, 3.0])` gives `2.0`.

### Outliers

`Robust` replaces the mean with the median and the standard deviation with the interquartile
range divided by 1.35. If the interquartile range is zero, `Mixed` falls back to the mean
and standard deviation. With Makie loaded, qualify the name as `Normalization.Mixed`.

Both modifiers raise a `MethodError` unless applied to `ZScore`, `Sigmoid`, `Center`, or
`OutlierSuppress`. For `Float32` data in version 0.9.3, only `Center` works with either
modifier. Convert the input with `Float64.(X)` for the other three methods.

### Combined modifiers

Make `NaNSafe` the outermost modifier so that `Robust` estimates the median and
interquartile range after omitting `NaN` values.

```@example Normalization
using Statistics
x = randn(200)
x[1] = 50.0
x[2] = NaN
N = fit(NaNSafe{Robust{ZScore}}, x)
y = normalize(x, N)
(median(filter(!isnan, y)), count(isnan, y))
```

The median is now zero and the `NaN` remains. Refit nested normalizations with `fit`,
since `fit!` fails for nested modifiers.

## Extensions

### Labeled arrays

With `DimensionalData` loaded, `UnitEnergy` uses ``\sum x^2 \Delta t`` for a regularly sampled
time series with sampling period ``\Delta t``. For a matrix with one variable per column,
set `dims = 1`, since the default ignores the sampling period.

In version 0.9.3, `UnitEnergy` fails for a regular series with negative values or with units
on the times alone. In either case use `x ./ sqrt.(sum(abs2, x; dims = 1) .* samplingperiod(x))`.

### Units

Load `Unitful` to fit and normalize arrays with units. Both operations require at least
five `Quantity` values. The fitted parameters have the units of the input, which `Center`
keeps and `ZScore` removes. Use `normalize` when the units change,
since `normalize!` cannot store dimensionless values in the original array.

Strip units with `ustrip.(X)` before using `HalfZScore`, inverting `Center`, or applying
`NaNSafe` directly to `ZScore`, `Sigmoid`, or `OutlierSuppress`.

### Data frames

With `DataFrames` loaded, `fit`, `normalize`, `denormalize`, and their in-place forms
treat a `DataFrame` as a matrix. Keep the columns in the same order for new data,
since parameters match columns by position.

```julia
using DataFrames
df = DataFrame(height = 170 .+ 10randn(50), mass = 70 .+ 9randn(50))
N = fit(ZScore, df; dims = 1)
normalize!(df, N)
```

For a data frame, `normalize!` requires a fitted normalization.

## Types and instances

Each normalization method is a subtype of `AbstractNormalization` that specifies the estimators and
the transformation. `fit` returns an instance holding the fitted parameters.

```julia
X = randn(100, 10)
N = fit(ZScore, X)
N isa AbstractNormalization && N isa ZScore     # true
```

To fit an instance in place, initialize the normalization with the element type of the
data, e.g., `ZScore{eltype(X)}(; dims = 1)`.

```julia
N = ZScore{Float64}(; dims = 2)
!isfit(N)                           # true: no parameters yet

fit!(N, X; dims = 1)                # computes the parameters, sets dims
Normalization.dims(N) == 1          # true
```

For a modifier (a subtype of `AbstractModifier`), `NaNSafe{ZScore}` leaves the element type
unspecified (`Any`), while `NaNSafe{ZScore{Float64}}` sets it to `Float64`.

### Properties

`params` and `Normalization.dims` require an instance. The other functions also accept a type.

| Function | Returns |
|:---|:---|
| `params(N)` | the parameters, as a tuple of arrays with size 1 along `dims` |
| `isfit(N)` | whether the parameters have been computed |
| `eltype(N)` | the element type of the parameters |
| `Normalization.dims(N)` | the dimensions that share one set of parameters |
| `Normalization.estimators(N)` | parameter estimators, e.g., `(mean, std)` for `ZScore` |
| `Normalization.forward(N)` | the formula, as a function of the parameters |
| `Normalization.inverse(N)` | the inverse formula, as a function of the parameters |

For a 100 × 10 matrix fitted with `dims = 1`, each array in `params(N)` has size `(1, 10)`.
Pass the parameters to `forward` or `inverse` before the value to transform.
For example, `Normalization.forward(ZScore)(1.0, 2.0)(5.0)` gives `2.0`, and
`Normalization.inverse(ZScore)(1.0, 2.0)(2.0)` gives `5.0`.
