# [Normalization.jl](https://github.com/brendanjohnharris/Normalization.jl)

With `Normalization` you can fit a transformation to one array and apply it to another.
For example, you might want to express new measurements in standard deviations from the mean of an earlier recording.

## Installation

To install `Normalization` on its own, run the following commands in Julia.

```julia
using Pkg
Pkg.add("Normalization")
```

If you've already loaded `TimeseriesTools` you can replace `using Normalization, Statistics` below with `using Statistics`.
We'll also use `Statistics` for `mean` and `std`.

## Normalizing an array

Let's calculate z-scores for two variables, one in each column of a matrix.

```@example Normalization
using Normalization, Statistics
X = [1.0 10
     2.0 20
     3.0 30]
normalize(X, ZScore; dims = 1)
```

Why do we get the same numbers in both columns?
With `dims = 1` we subtract each column's own mean and divide by its standard deviation.
You can see both sets of parameters if you separate the fitting step from the normalization.

```@example Normalization
N = fit(ZScore, X; dims = 1)
params(N)
```

The first array holds the two means and the second the two standard deviations.
Once we have `N`, we can also undo the transformation.

```@example Normalization
Y = normalize(X, N)
denormalize(Y, N) ≈ X
```

To overwrite the input, use `normalize!(X, N)` or `denormalize!(Y, N)`.

### New data

Now let's take two more measurements of each variable.
We'll reuse `N` so that a value of 30 in the second column still gives us a z-score of 1.

```@example Normalization
Xnew = [4.0 30
        5.0 50]
normalize(Xnew, N)
```

To normalize training and test data this way, fit the transformation on the training set and use it for both.

### Choice of dimensions

By default (`dims = nothing`) `fit` computes one set of parameters for the whole array.
To normalize each slice `A[:, :, i]` separately, we can give `dims` the first two dimensions.

```@example Normalization
A = rand(100, 100, 10)
normalize!(A, ZScore; dims = [1, 2])
all(std(A; dims = [1, 2]) .≈ 1)
```

For a [labeled array](#Labeled-arrays) you can look up a dimension by name, e.g. `dims = dimnum(ts, 𝑡)` for time in a `Timeseries` called `ts`.

### Number types

For ordinary arrays the parameters and output have the input element type by default.
If your data consists of integers, use `float.(X)` first so the array can hold fractional values.
You can set the parameter type separately, e.g. `fit(ZScore{Float32}, X)`.

## Methods

Let's compare the transformations on the same sample.
Each plot shows the input distribution at the top and the output distribution on the right.

```@example Normalization
using Random
Random.seed!(0)
x = 1.25 .* randn(100) .+ 0.5
nothing # hide
```

To reproduce a plot, load `CairoMakie` and call `normviz(x, y)` after computing `y` in the corresponding tab. For `OutlierSuppress` use `normviz(xs, y)`.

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

Apply a sigmoid to the z-score to get a value between 0 and 1.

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

What happens if new values fall outside the fitted range?
`MinMaxClip` clips the result to the interval from 0 to 1.
Here we estimate the minimum and maximum using only values between -1 and 1.

$$\min\left(\max\left(\frac{x - \min x}{\max x - \min x}, 0\right), 1\right)$$

```@example Normalization
N = fit(MinMaxClip, x[abs.(x) .< 1])
y = normalize(x, N)
normviz(x, y) # hide
```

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
Let's add an outlier to our sample to see the effect.

$$\max(\min(x, \mu + 5\sigma), \mu - 5\sigma)$$

```@example Normalization
xs = [x; 20.0]
y = normalize(xs, OutlierSuppress)
normviz(xs, y) # hide
```

:::

`MinMaxClip` and `OutlierSuppress` lose information when they clip a value, so calling `denormalize` with either method throws an error.

!!! note
    If you fit to a constant column, `ZScore`, `Sigmoid`, `MinMax`, and `HalfZScore` give `NaN` for that column.
    Dividing by zero can also give `Inf` for new data.
    `MinMaxClip` maps the constant to 0.5, smaller values to 0, and larger ones to 1.

## Missing values and outliers

### NaN values

A single `NaN` makes both the mean and standard deviation `NaN`.
To skip these entries when fitting, wrap `ZScore` in the `NaNSafe` modifier.

```@example Normalization
x = [1.0, 2.0, NaN, 3.0]
normalize(x, NaNSafe{ZScore})
```

Notice that the `NaN` stays in place. To skip it in a single statistic, use `nansafe(mean)(x)`.
If you have `missing` values, first convert them with `coalesce.(x, NaN)`.

`NaNSafe` works with all the methods above except `UnitEnergy`.
When fitting each column with `NaNSafe`, remove columns containing only `NaN` first. Otherwise `MinMax`, `MinMaxClip`, `HalfZScore`, `Robust`, and `Mixed` throw an error.
If all remaining values are equal, `NaNSafe{MinMaxClip}` maps a `NaN` to 0.

### Outliers

To reduce the influence of outliers you can replace the mean with the median and the standard deviation with the interquartile range divided by 1.35.
Let's add an outlier to our sample and use `Robust` to make both substitutions.

```@example Normalization
x = [1.0, 2.0, NaN, 3.0, 50.0]
N = fit(NaNSafe{Robust{ZScore}}, x)
normalize(x, N)
```

With `NaNSafe` on the outside the `NaN` is skipped before calculating the median. Keep the modifiers in this order.
To fit a nested normalization again use `fit`, as `fit!` fails here.

If the interquartile range is zero, `Normalization.Mixed` falls back to the mean and standard deviation.
Otherwise it works like `Robust`. Use the prefix if you've also loaded Makie, which exports its own `Mixed`.

Both modifiers work with `ZScore`, `Sigmoid`, `Center`, and `OutlierSuppress`. Other methods give a `MethodError`.

## Extensions

### Labeled arrays

With `DimensionalData` loaded, `UnitEnergy` includes the sampling period in the energy ``\sum x^2 \Delta t`` of a regularly sampled time series.
For a matrix indexed by time and variable, use `dims = 1` as the default ignores the sampling period.

For series with negative values or units on the time axis alone, see the [workaround below](#Limitations).

### Units

With `Unitful` loaded, `fit` and `normalize` accept arrays of at least five quantities.
For example, if the measurements are in volts, `ZScore` fits a mean and standard deviation in volts and returns dimensionless values.
Use `normalize` here, since `normalize!` can't store them in the original array.
`Center` leaves the units unchanged.

For combinations that require you to strip the units first, see [Limitations](#Limitations).

### Data frames

With `DataFrames` loaded, `fit`, `normalize`, `denormalize`, and their in-place versions treat a `DataFrame` as a matrix.
Here we normalize each column separately.

```julia
using DataFrames
df = DataFrame(height = 170 .+ 10randn(50), mass = 70 .+ 9randn(50))
N = fit(ZScore, df; dims = 1)
normalize!(df, N)
```

Pass an instance such as `N` to `normalize!` here. Passing the type `ZScore` fails.
The parameters follow the column order, so keep the same order when you apply `N` to another data frame.

## Limitations

In version 0.9.3 you may run into the following problems.

- `Robust` and `Mixed` can give a `MethodError` on `Float32` data, except with `Center`. Convert the data with `Float64.(x)` first.
- `UnitEnergy` on a time series fails if the series has negative values or if only the times have units. With `TimeseriesTools` you can compute the result directly as `x ./ sqrt.(sum(abs2, x; dims = 1) .* samplingperiod(x))`.

Strip the units with `ustrip.(X)` before fitting in the following cases.

- You're using `HalfZScore`, `NaNSafe{ZScore}`, `NaNSafe{Sigmoid}`, or `NaNSafe{OutlierSuppress}`.
- You need to call `denormalize` with `Center`, `NaNSafe{MinMax}`, or `NaNSafe{UnitPower}`.

## Types and instances

`ZScore` is a subtype of `AbstractNormalization`. So far we've used `fit` to create an instance with parameters.
You can also start with an empty instance and fit it in place. For `fit!` the element type has to match the data.

```@example Normalization
N = ZScore{eltype(X)}()
isfit(N)
```

Let's fit `N` to our original two columns and check the result.

```@example Normalization
fit!(N, X; dims = 1)
isfit(N), Normalization.dims(N), params(N)
```

For the functions that compute and apply the parameters, see the [reference](reference.md).
