```@meta
CurrentModule = MoreMaps
```

# [MoreMaps.jl](https://www.github.com/brendanjohnharris/MoreMaps.jl)

`MoreMaps` extends Julia's `map` to run in parallel, report progress, and map over
nested arrays or combinations of inputs.

## Quick start

Start Julia with `julia -t auto` to use several threads. Pass a `Chart` between the
function and the data to combine threading with progress messages.

```@example MoreMaps
using MoreMaps
x = rand(100)

C = Chart(Threaded(), LogLogger(10))    # with about 10 messages
y = map(sqrt, C, x)
```

For a backend or logger alone, omit the chart, e.g., `map(sqrt, Threaded(), x)` or
`map(sqrt, LogLogger(5), x)`.

## Basics

| Setting | Default | Behavior |
|:---|:---|:---|
| [`backend`](backends.md) | `Sequential()` | One element at a time |
| [`progress`](progress.md) | `NoProgress()` | No messages |
| [`leaf`](leaf.md) | `MoreMaps.All` | Each element of the outer array |
| [`expansion`](expansion.md) | `NoExpansion()` | Inputs paired element by element |

`Chart` accepts keywords or positional arguments in any order. Pass a type
for `leaf` and a function for a custom `expansion`.

```julia
Chart()
Chart(backend = Sequential(), progress = NoProgress(),
      leaf = MoreMaps.All, expansion = NoExpansion())
Chart(Sequential(), NoProgress(), MoreMaps.All, NoExpansion())
```

### Tuples and named tuples

Tuples and named tuples retain their form unless you specify an expansion.

```@example MoreMaps
map(x -> x^2, Chart(), (1, 2, 3))                # a tuple
map(x -> x^2, Chart(), (a = 1, b = 2, c = 3))    # a named tuple
```

## Time series

To compute a spectrum per variable in parallel, map over the columns of a multivariate
time series. The result retains the variable labels.

```@example MoreMaps
using TimeseriesTools
t = (0:999) * 0.01
X = Timeseries(randn(1000, 4), t, Var(1:4))    # 4 variables
S = map(x -> powerspectrum(x, 0.5), Chart(Threaded()),
        eachslice(X; dims = Var))
S[Var = At(2)]                                 # spectrum of variable 2
```

`stack(S)` joins the spectra into one array with dimensions `𝑓` and `Var`.

## Differences from `Base.map`

Use one kind of input per call (arrays, tuples, or named tuples). For named tuples,
the names and their order must match. Call `collect` first on a generator, a `zip`, or a
dictionary.

Without an expansion, the first array sets the output dimensions. Extra elements in
later arrays are silently ignored, while shorter arrays raise a `BoundsError`.

`MoreMaps` infers the output element type from the function and the input element types
before evaluating the function. For example, `map(identity, Chart(), Any[1, 2.5])`
returns a `Vector{Any}`, whereas `map(identity, Any[1, 2.5])` returns a `Vector{Real}`.
A nonconstant global can also give a `Vector{Any}`. Declare the global `const` or narrow
the result with `identity.(y)`.
