# [Normalization.jl](https://github.com/brendanjohnharris/Normalization.jl)

`Normalization` fits a transformation to an array.
For example, you can express a new measurement in standard deviations from the mean of an earlier recording.

## Installation

[`TimeseriesTools`](../TimeseriesTools/index.md) re-exports `Normalization`. To install `Normalization` separately, use Julia's package manager.

```julia
using Pkg
Pkg.add("Normalization")
```

## Normalizing an array

The columns of `X` contain measurements of two variables.
To standardize each column separately, calculate z-scores along the first dimension, down the rows.

```@example Normalization
using Normalization, Statistics
X = [1.0 10
     2.0 20
     3.0 30]
normalize(X, ZScore; dims = 1)
```

Both columns give the same z-scores, although the values in the second are ten times as large.
Each column has its own mean and standard deviation. To retain these parameters, fit the transformation with `fit`.

```@example Normalization
N = fit(ZScore, X; dims = 1)
params(N)
```

The first array contains the column means and the second contains the standard deviations.
The fitted transformation `N` can also recover the original values.

```@example Normalization
Y = normalize(X, N)
denormalize(Y, N) ≈ X
```

To overwrite the input array, use `normalize!(X, N)` or `denormalize!(Y, N)`.

### New data

For two new measurements of each variable, apply the same `N` without refitting.

```@example Normalization
Xnew = [4.0 30
        5.0 50]
normalize(Xnew, N)
```

The value 30 in the second column still lies one standard deviation above the original mean.
If you have separate training and test sets, estimate the parameters from the training set alone and apply the same transformation to both.

### Choice of dimensions

By default, `fit` estimates one set of parameters for the whole array (`dims = nothing`).
To standardize each slice `A[:, :, i]` separately, fit over the first two dimensions together.
```@example Normalization
using Random
Random.seed!(1)
A = rand(100, 100, 10)
normalize!(A, ZScore; dims = [1, 2])
all(std(A; dims = [1, 2]) .≈ 1)
```

For a [labeled array](#Labeled-arrays), use `dimnum` to find the dimension number, e.g., `dims = dimnum(ts, 𝑡)` for time in a series `ts`.

### Number types

For a numeric array, `normalize` preserves the input element type.
Convert integers with `float.(X)` first so the result can hold fractional values.
You can specify the parameter type separately, as in `fit(ZScore{Float32}, X)`.

## Methods

The plots compare the transformations on the sample `x` below. For `OutlierSuppress`, we add one outlier to form `xs`.
Each point pairs an input with its normalized value.
The distributions above and to the right show the input and output, respectively.

```@example Normalization
Random.seed!(0)
x = 1.25 .* randn(100) .+ 0.5
nothing # hide
```

In the formulas, ``\mu`` and ``\sigma`` denote the sample mean and standard deviation.
To reproduce a figure, define `normviz` below and call `normviz(x, y)` after computing `y` in the corresponding tab. For `OutlierSuppress`, use `normviz(xs, y)`.

::: details Plotting function

```@example Normalization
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
nothing # hide
```

:::

:::tabs

== ZScore

Subtract the mean and divide by the standard deviation.

$$\frac{x - \mu}{\sigma}$$

```@example Normalization
y = normalize(x, ZScore)
normviz(x, y) # hide
```

== Sigmoid

A sigmoid maps a z-score of zero to 0.5. The output approaches 0 and 1 at the two extremes.

$$\left[1 + \exp\left(-\frac{x-\mu}{\sigma}\right)\right]^{-1}$$

```@example Normalization
y = normalize(x, Sigmoid)
normviz(x, y) # hide
```

== MinMax

Map the minimum to 0 and the maximum to 1.

$$\frac{x - \min x}{\max x - \min x}$$

```@example Normalization
y = normalize(x, MinMax)
normviz(x, y) # hide
```

== MinMaxClip

Here we fit `MinMaxClip` to the values between −1 and 1, then apply the transformation to the full sample.
In the formula, ``\min x`` and ``\max x`` refer to the values used for the fit.

$$\min\left(\max\left(\frac{x - \min x}{\max x - \min x}, 0\right), 1\right)$$

```@example Normalization
N = fit(MinMaxClip, x[abs.(x) .< 1])
y = normalize(x, N)
normviz(x, y) # hide
```

The horizontal parts of the curve correspond to values outside the fitted range. All values below the fitted minimum map to 0, and all those above the maximum map to 1.

== Center

Subtract the mean.

$$x - \mu$$

```@example Normalization
y = normalize(x, Center)
normviz(x, y) # hide
```

== UnitEnergy

Scale the sum of squares to 1 for a plain array, where ``\Delta t = 1``.
For a regularly sampled time series, see [Labeled arrays](#Labeled-arrays).

$$\frac{x}{\sqrt{\sum x^2 \cdot \Delta t}}$$

```@example Normalization
y = normalize(x, UnitEnergy)
normviz(x, y) # hide
```

== UnitPower

Scale the mean square to 1.

$$\frac{x}{\sqrt{\langle x^2 \rangle}}$$

```@example Normalization
y = normalize(x, UnitPower)
normviz(x, y) # hide
```

== HalfZScore

Shift the minimum to 0 and scale to the standard deviation of a standard half-normal distribution.

$$\sqrt{1-2/\pi} \cdot \frac{x - \min x}{\sigma}$$

```@example Normalization
y = normalize(x, HalfZScore)
normviz(x, y) # hide
```

== OutlierSuppress

Clip values more than five standard deviations from the mean.
Here we add one outlier to the sample before estimating the mean and standard deviation.

$$\max(\min(x, \mu + 5\sigma), \mu - 5\sigma)$$

```@example Normalization
xs = [x; 20.0]
y = normalize(xs, OutlierSuppress)
normviz(xs, y) # hide
```


The point at 20 is clipped. The outlier also increases the standard deviation, raising the clipping threshold.

:::

`MinMaxClip` and `OutlierSuppress` lose the original values beyond the clipping thresholds.
`denormalize` throws an error for either method.

!!! note "Constant inputs"
    For a constant column, `ZScore`, `Sigmoid`, `MinMax`, and `HalfZScore` give `NaN` because the standard deviation or range is zero.
    Applying the fitted transformation to new data can give `Inf`.
    `MinMaxClip` maps the constant to 0.5, smaller values to 0, and larger values to 1.

## Missing values and outliers

### NaN values

One `NaN` makes the mean and standard deviation of an entire column `NaN`.
The modifier `NaNSafe` excludes these values when fitting the transformation.

```@example Normalization
x = [1.0, 2.0, NaN, 3.0]
normalize(x, NaNSafe{ZScore})
```

The missing entry remains `NaN` in the result.
For a single statistic, use `nansafe(mean)(x)`.
If your data contain `missing`, convert those entries first with `coalesce.(x, NaN)`.

`NaNSafe` works with all the methods above except `UnitEnergy`.
Before fitting each column separately, remove columns containing only `NaN`.
`MinMax`, `MinMaxClip`, `HalfZScore`, and the [outlier modifiers](#Outliers) `Robust` and `Mixed` need at least one value to estimate an extremum or quantile.

If you need to distinguish missing values from zeros, keep a copy of `isnan.(x)`.
When the remaining values are all equal, `NaNSafe{MinMaxClip}` maps a `NaN` to 0.

### Outliers

In the following sample, the value 50 raises the mean of the finite values from 2 to 14.
To reduce the influence of such outliers, `Robust` replaces the mean with the median and the standard deviation with the interquartile range divided by 1.35.

```@example Normalization
x = [1.0, 2.0, NaN, 3.0, 50.0]
N = fit(NaNSafe{Robust{ZScore}}, x)
normalize(x, N)
```

With `NaNSafe` on the outside, the median is computed from the four finite values.
Use `fit` for subsequent fits as well, since `fit!` fails with nested modifiers.

If many values are equal, the interquartile range can be zero.
In this case `Mixed` uses the mean and standard deviation. Otherwise it gives the same estimates as `Robust`.
With Makie loaded, qualify the name as `Normalization.Mixed`.

Use either modifier with `ZScore`, `Sigmoid`, `Center`, or `OutlierSuppress`. Other methods give a `MethodError`.
For `Float32` data in version 0.9.3, convert the values with `Float64.(x)` before fitting. Only `Center` works in single precision with these modifiers.

## Extensions

### Labeled arrays

With `DimensionalData` loaded, `UnitEnergy` includes the sampling period ``\Delta t`` in the energy ``\sum x^2 \Delta t`` of a regular series.
For a matrix with one variable per column, specify `dims = 1`, since the default ignores the sampling period.

For a signal with negative values or with units on the time axis alone, compute the energy directly.
In these cases `UnitEnergy` can fail in version 0.9.3.
With `TimeseriesTools` loaded, the normalized series is `x ./ sqrt.(sum(abs2, x; dims = 1) .* samplingperiod(x))`.

### Units

Load `Unitful` to fit a normalization to measurements with units.
Both `fit` and `normalize` need at least five values to infer the units.
For voltages, `ZScore` fits a mean and standard deviation in volts and returns dimensionless values.
Use `normalize` here, since `normalize!` cannot store the result in the original array.
`Center` preserves the units.

For methods that fail on quantities, fit the normalization to `ustrip.(X)`.
Keep the original unit if you need to restore it after `denormalize`.

| Operation requiring plain numbers | Normalization |
|:---|:---|
| Fitting | `HalfZScore`, `NaNSafe{ZScore}`, `NaNSafe{Sigmoid}`, `NaNSafe{OutlierSuppress}` |
| Inverting a fitted transformation | `Center`, `NaNSafe{MinMax}`, `NaNSafe{UnitPower}` |

### Data frames

With `DataFrames` loaded, each column of a data frame can have its own fitted parameters.
Pass the fitted normalization to `normalize!`. Passing the type `ZScore` directly fails for a data frame.

```julia
using DataFrames
df = DataFrame(height = 170 .+ 10randn(50), mass = 70 .+ 9randn(50))
N = fit(ZScore, df; dims = 1)
normalize!(df, N)
```

Keep the columns in the same order for new data, since the parameters match columns by position.

## Types and instances

`ZScore` is a subtype of `AbstractNormalization`.
In the examples above, `fit` returns an instance that holds the parameters.
For an in-place fit, create an empty instance with the element type of the data.

```@example Normalization
N = ZScore{eltype(X)}()
isfit(N)
```

Fit the two columns of the original matrix separately.

```@example Normalization
fit!(N, X; dims = 1)
isfit(N), Normalization.dims(N), params(N)
```

Each parameter array has one row and two columns, with one estimate per variable.
See the [reference](reference.md) for the functions that estimate and apply the parameters.
