```@meta
CurrentModule = TimeseriesBase
```

# Saving and loading

Use `.jld2` to preserve a time series and its metadata or `.tsv` to exchange data with other
programs. For a recording in a different format, [read the columns directly](#Files-from-other-programs).

## One time series

[`savetimeseries`](@ref) and [`loadtimeseries`](@ref) infer the format from the
file extension. For `.jld2` files, load [JLD2.jl](https://github.com/JuliaIO/JLD2.jl).

```@example io
using TimeseriesTools, Unitful, JLD2
x = Timeseries(rand(5), (0.0:0.1:0.4) * u"s") * u"V"
dir = mktempdir()                              # a temporary folder
savetimeseries(joinpath(dir, "x.jld2"), x)
y = loadtimeseries(joinpath(dir, "x.jld2"))
y == x
```

## Text files

A `.tsv` file contains a four-line header followed by a tab-separated table with time
in the first column. Reading and writing this format requires no additional package.

```@example io
savetimeseries(joinpath(dir, "x.tsv"), x)
print(read(joinpath(dir, "x.tsv"), String))
```

The header records the name, metadata, reference dimensions, and dimension names.
A reference dimension records a selection, such as the channel chosen from a multivariate series.
`loadtimeseries` restores units and date types from the metadata, but reads the times
as a vector. Use [`regularize`](utils.md#Nearly-regular-times) to recover a range.

```@example io
z = loadtimeseries(joinpath(dir, "x.tsv"))
unit(z), timeunit(z), z isa RegularTimeseries, regularize(z) == x
```

For dates, use `regularize(relabel(z, 𝑡 => times(z)))`. A fixed time step cannot
in general reproduce a monthly or yearly calendar.

## Limits of text files

`loadtimeseries` parses column labels as Julia expressions, so even a label can change
when you reload a text file.

| Saved | Loaded |
|:---|:---|
| Name, such as `:lfp` | string, `"lfp"`, lost if the values have units |
| Metadata key, such as `:subject` | string, `"subject"` |
| Integers and `Bool` values | usually `Float64` |
| `missing` and complex values | strings |
| Label `"V1"` | symbol, `:V1` |
| Label `"ch-1"` | expression, `ch - 1` |
| Reference dimensions | not read back |

For example, a binned [spike train](../analysis/spiketrains.md) loses its `SpikeTrain`
type when the `Bool` values become numbers.

Use `.jld2` for arrays with more than two dimensions or for labels containing spaces
or units. For text output, strip compound units such as `m/s` or `V^2/Hz` with
[`ustripall`](unitful.md#Removing-and-restoring-units) first. On macOS, also strip powers
such as `V^2`.

## Files from other programs

`loadtimeseries` expects the header written by `savetimeseries`. To import a `.csv` recording,
pass the data columns, time points, and channel labels to [`Timeseries`](@ref).

```@example io
using DelimitedFiles
file = joinpath(dir, "recording.csv")          # a small example file
write(file, "time,V1,CA1\n0.0,1.2,0.3\n0.1,1.1,0.5\n0.2,0.9,0.4\n")

table, header = readdlm(file, ','; header = true)
t = table[:, 1]
channels = Var(String.(header[2:end]))         # "V1" and "CA1"
r = regularize(Timeseries(table[:, 2:end], t, channels))
r[Var = At("CA1")]
```

Convert empty cells or text such as `NA` in the data columns to `NaN` before constructing the series.

```julia
t = Float64.(table[:, 1])
data = [v isa Number ? Float64(v) : NaN for v in table[:, 2:end]]
```

Use [`impute`](../analysis/interpolation.md#Missing-values) for missing values at known times.
If whole rows are missing, the resulting gaps in the time axis can make `regularize` fail.
Use [`resample`](../analysis/interpolation.md#New-time-points) to interpolate onto a regular grid.

## Spectra and several arrays

Use `JLD2` directly to store a spectrum or several arrays in one file.

```@example io
S = Spectrum(0.0:0.5:2.0, rand(5))
jldsave(joinpath(dir, "results.jld2"); S, x)
load(joinpath(dir, "results.jld2"), "S") == S
```

## Missing dimension types

If the package defining a custom dimension is absent, `JLD2.load` can fail to reconstruct
the array. [`loadtoolsarray`](@ref) substitutes a generic `Dim{name}` for each missing
dimension type and preserves the labels.

```julia
using JLD2
x = loadtoolsarray(joinpath(dir, "results.jld2"), "x")
```

For several arrays, pass `typemap = toolsarray_typemap` to `jldopen`.

## Reference

```@docs
savetimeseries
savets
loadtimeseries
loadts
loadtoolsarray
toolsarray_typemap
```
