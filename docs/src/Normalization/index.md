

```@setup Normalization
using Normalization
using CairoMakie

function normviz(x, y)
    _limits = extrema([x y])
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

This package allows you to easily normalize an array over any combination of dimensions, with a bunch of methods (z-score, sigmoid, centering, minmax, etc.) and modifiers (robust, mixed, NaN-safe).

## Installation

```julia
using Pkg
Pkg.add("Normalization")
using Normalization, Statistics   # Statistics provides the `mean` and `std` used below
```

`using TimeseriesTools` also loads `Normalization`, but not `Statistics`.

## Usage

Each normalization method is a subtype of `AbstractNormalization`.
Each `AbstractNormalization` subtype has its own `estimators` and `forward` methods that define how parameters are calculated and the normalization formula.
Each `AbstractNormalization` instance contains the concrete parameter values for a normalization, fit to a given input array.

You can work with `AbstractNormalization`s as either types or instances.
The type approach is useful for concise code, whereas the instance approach is useful for performant mutations.
In the examples below we use the `ZScore` normalization, but the same syntax applies to all `Normalization`s.

### Fit to a type
```julia
X = randn(100, 10)
N = fit(ZScore, X; dims=nothing) # eltype inferred from X
N = fit(ZScore{Float32}, X; dims=nothing) # eltype set to Float32
N isa AbstractNormalization && N isa ZScore # Returns a concrete AbstractNormalization
```

`dims` lists the dimensions that share one set of parameters. The default, `dims=nothing`, uses all of them: one mean and one standard deviation for the whole array. For a matrix with one channel or feature per column, `dims=1` normalizes each column separately. For a labeled array, get the number with `dims=dimnum(X, 𝑡)`.

The output takes the element type of `X`, and so do the parameters unless you set another type, as above. An integer array cannot hold the normalized values, so convert it first: `normalize(float.(X), ZScore)`.

### Fit to an instance
```julia
X = randn(100, 10)
N = ZScore{Float64}(; dims=2) # Initializes with empty parameters
N isa AbstractNormalization && N isa ZScore # Returns a concrete AbstractNormalization
!isfit(N)

fit!(N, X; dims=1) # Fit normalization in-place, and update the `dims`
Normalization.dims(N) == 1
```
The element type is required, and must match the data: `ZScore{eltype(X)}(; dims=1)`.

## Normalization and denormalization
With a fit normalization, there are two approaches to normalizing data: in-place and
out-of-place.
```julia
_X = copy(X)
normalize!(_X, N) # Normalizes in-place, updating _X
Y = normalize(X, N) # Normalizes out-of-place, returning a new array
normalize(X, ZScore; dims=1) # For convenience, fits and then normalizes
```
A fitted normalization also applies to new data, such as a test set that must be normalized with the parameters of the training set:
```julia
train, test = X[1:80, :], X[81:end, :]
N_train = fit(ZScore, train; dims=1)
normalize(test, N_train)
```
For most normalizations, there is a corresponding denormalization that
transforms data to the original space.
```julia
Z = denormalize(Y, N) # Denormalizes out-of-place, returning a new array
Z ≈ X
denormalize!(Y, N) # Denormalizes in-place, updating Y
```

Both syntaxes allow you to specify the dimensions to normalize over. For example, to normalize each 2D slice (i.e. iterating over the 3rd dimension) of a 3D array:
```julia
X = rand(100, 100, 10)
N = fit(ZScore, X; dims=[1, 2])
normalize!(X, N) # Each [1, 2] slice is normalized independently
all(std(X; dims=[1, 2]) .≈ 1) # true
```

## Normalization methods

Any of these normalizations will work in place of `ZScore` in the examples above. Each figure shows the output against the input, with the distribution of both.

:::tabs

== ZScore

Subtract the mean and scale by the standard deviation (aka standardization)

$$\frac{x - \mu}{\sigma}$$

```@example Normalization
x = 1.5.*randn(100) .+ 0.5
N = fit(ZScore, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== Sigmoid

Map to the interval ``(0, 1)`` by applying a sigmoid transformation

$$\left[1 + \exp(-\frac{x-\mu}{\sigma})\right]^{-1}$$

```@example Normalization
x = 1.25.*randn(100) .+ 1.0
N = fit(Sigmoid, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== MinMax

Scale to the unit interval

$$\frac{x - \inf{x}}{\sup{x} - \inf{x}}$$

```@example Normalization
x = 1.25.*randn(100) .+ 0.5
N = fit(MinMax, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== MinMaxClip

As `MinMax`, but clipping out-of-range values to ``[0, 1]`` and mapping a constant input to
``1/2`` rather than returning `NaN`

$$\min\left(\max\left(\frac{x - \inf{x}}{\sup{x} - \inf{x}}, 0\right), 1\right)$$

```@example Normalization
x = 1.25.*randn(100) .+ 0.5
N = fit(MinMaxClip, x[1:50])      # fit to half the data...
y = normalize(x, N)               # ...so some values fall outside [0, 1] and are clipped
normviz(x, y) # hide
```

== Center

Subtract the mean

$$x - \mu$$

```@example Normalization
x = 1.25.*randn(100) .+ 0.5
N = fit(Center, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== UnitEnergy

Scale to have unit energy

$$\frac{x}{\sqrt{\sum x^2 \cdot \Delta t}}$$

For a plain array, ``\Delta t = 1``. For a time series, see [Extensions](#Extensions).

```@example Normalization
x = 1.25.*randn(100) .+ 0.5
N = fit(UnitEnergy, x)
y = normalize(x, N)
normviz(x, y) # hide
```


== UnitPower

Scale to have unit average power

$$\frac{x}{\sqrt{\langle x^2 \rangle}}$$

```@example Normalization
x = 1.25.*randn(100) .+ 0.5
N = fit(UnitPower, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== HalfZScore

Subtract the minimum, and scale to the standard deviation of a standard half-normal distribution

$$\sqrt{1-2/\pi} \cdot \frac{x - \inf{x}}{\sigma}$$

```@example Normalization
x = 1.25.*randn(100) .+ 0.5
N = fit(HalfZScore, x)
y = normalize(x, N)
normviz(x, y) # hide
```

== OutlierSuppress

Clip values outside of $\mu \pm 5\sigma$

$$\max(\min(x, \mu + 5\sigma), \mu - 5\sigma)$$

```@example Normalization
x = randn(100)
x[end] = 20.0                     # clipped to about 11, since the outlier also inflates σ
N = fit(OutlierSuppress, x)
y = normalize(x, N)
normviz(x, y) # hide
```

:::

!!! note "Constant inputs and inverses"
    When all values are identical, as in a flat channel, the range and the standard deviation are
    zero, so `MinMax`, `ZScore`, `Sigmoid`, and `HalfZScore` return only `NaN`s. `MinMaxClip` maps a constant input
    to the midpoint of the unit interval instead, and clips anything outside the fitted range to
    ``[0, 1]``. The two methods that clip, `MinMaxClip` and `OutlierSuppress`, are not
    invertible, so `denormalize` throws an error for both.

## Normalization modifiers
What if the input data contains NaNs or outliers?
We provide `AbstractModifier` types that can wrap an `AbstractNormalization` to modify its behavior.

Any concrete modifier type `Modifier <: AbstractModifier` (for example, `NaNSafe`) can be applied to a concrete normalization type `Normalization <:AbstractNormalization`:
```julia
    N = NaNSafe{ZScore} # A combined type with a free `eltype` of `Any`
    N = NaNSafe{ZScore{Float64}} # A concrete `eltype` of `Float64`
```
A modified normalization can be used wherever a plain one can, for example `fit(NaNSafe{ZScore}, X; dims=1)` or `normalize(X, Robust{ZScore})`.

### NaN-safe normalizations
A `NaN` in the input makes the fitted parameters `NaN`, and most methods then return `NaN` for every value that shares those parameters.
To circumvent this, any normalization except `UnitEnergy` can be made '`NaN`-safe' with the `NaNSafe` modifier: the parameters are fitted to the values that are not `NaN`, and each `NaN` stays in place. (`MinMaxClip` is an exception: if all other values are equal, it returns 0 for a `NaN`.)
`missing` values are not handled; convert them first with `coalesce.(X, NaN)`.
The function `nansafe` does the same for a statistic: `nansafe(mean)([1.0, NaN, 3.0])` returns `2.0`.

### Robust modifier
The `Robust` modifier can be used with the normalizations built on the mean and the standard deviation: `ZScore`, `Sigmoid`, `Center`, and `OutlierSuppress`. The others throw a `MethodError`.
The `Robust` modifier converts the `mean` to `median` and `std` to `iqr/1.35`, giving a normalization that is less sensitive to outliers.

### Mixed modifier
The `Mixed` modifier defaults to the behavior of `Robust` but uses the regular parameters (`mean` and `std`) if the `iqr` is 0. It applies to the same four normalizations. Makie exports a different `Mixed`, so write `Normalization.Mixed` when both packages are loaded.

### Example
An outlier and a `NaN` in the input, handled by composing the two modifiers. `NaNSafe` must be the outer one. To refit a composed normalization, call `fit` again, since `fit!` throws an error:

```@example Normalization
using Statistics
x = randn(200); x[1] = 50.0; x[2] = NaN
N = fit(NaNSafe{Robust{ZScore}}, x)
y = normalize(x, N)
(median(filter(!isnan, y)), count(isnan, y))   # centred on the median; only the NaN stays NaN
```

Compare `fit(ZScore, x)`, whose parameters would both be `NaN`.

## Extensions

Three package extensions widen the kinds of input `Normalization` accepts:

- **`using DimensionalData`**: `UnitEnergy` on a regularly sampled `DimArray` (such as a
  `TimeseriesTools` series) accounts for the grid spacing, so the energy is ``\sum x^2 \Delta t``
  rather than ``\sum x^2``. For a matrix over time and variable, normalize along time with `dims=1`,
  since the default `dims` ignores the spacing. In version 0.9.3, the method throws an error if any value
  is negative, or if the times have units and the values have none; scale such a series with
  `x ./ sqrt(sum(abs2, x) * samplingperiod(x))`.
- **`using Unitful`**: arrays of at least five `Quantity` values can be fit and normalized; the
  parameters take the units of the data and the output takes the units of the formula
  (dimensionless for a `ZScore`, the units of the data for `Center`). Use `normalize` rather than
  `normalize!`, which cannot write a dimensionless result into an array with units. Three
  combinations need the units stripped first, with `ustrip.(X)`: `HalfZScore`; `denormalize` with
  `Center`; and `NaNSafe` directly around `ZScore`, `Sigmoid`, or `OutlierSuppress`.
- **`using DataFrames`**: `fit`, `normalize`, `denormalize`, and their in-place forms accept a
  `DataFrame`, treating it as a matrix. Pass `dims=1` to normalize each column:
  `N = fit(ZScore, df; dims=1); normalize!(df, N)`. `normalize!` needs a fitted normalization here, not a
  type.

## Properties and traits

`forward`, `inverse`, `estimators`, and `dims` are not exported, so write the `Normalization.` prefix. `Normalization.dims` and `params` need an instance; the others also take a normalization type.

| Function | Returns |
|---|---|
| `Normalization.estimators(N)` | the functions that compute the parameters: `(mean, std)` for `ZScore` |
| `Normalization.forward(N)` | a function of the parameters that returns the map applied to each value: `Normalization.forward(ZScore)(1.0, 2.0)(5.0) == 2.0` |
| `Normalization.inverse(N)` | the same for the inverse map: `Normalization.inverse(ZScore)(1.0, 2.0)(2.0) == 5.0` |
| `eltype(N)` | the element type of the parameters |
| `Normalization.dims(N)` | the dimensions that share one set of parameters |
| `params(N)` | the parameters, as a tuple of arrays with size 1 along `dims`: a 100 × 10 matrix fitted with `dims=1` gives arrays of size `(1, 10)` |
| `isfit(N)` | whether the parameters have been computed |
