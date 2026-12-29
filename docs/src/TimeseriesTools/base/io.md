```@meta
CurrentModule = TimeseriesBase
```

# Saving and loading

Use `.jld2` to preserve a time series and its metadata for another Julia session.
A [tab-separated text file](#Text-files) lets you exchange measurements with other programs.

## One time series

[`savetimeseries`](@ref) and [`loadtimeseries`](@ref) infer the format from the file extension.
For `.jld2` files, load [JLD2.jl](https://github.com/JuliaIO/JLD2.jl).
Here we save five voltage measurements in a temporary directory.

```@example io
using TimeseriesTools, Unitful, JLD2
x = Timeseries(rand(5), (0.0:0.1:0.4) * u"s") * u"V"
dir = mktempdir()                              # a temporary folder
savetimeseries(joinpath(dir, "x.jld2"), x)
y = loadtimeseries(joinpath(dir, "x.jld2"))
y == x
```

## Text files

Writing the same recording to a `.tsv` file requires no additional package.

```@example io
savetimeseries(joinpath(dir, "x.tsv"), x)
print(read(joinpath(dir, "x.tsv"), String))
```

The first column holds the times and the second the voltages.
The units appear in the header so the table contains plain numbers.

The four lines beginning with `#` give the name, metadata, reference dimensions, and dimension names.
A reference dimension records a selection, such as the channel chosen from a multivariate series.
Here the lines for the name and reference dimensions are empty.

`loadtimeseries` restores the units from the header, but reads the sample times as a vector.
For evenly spaced times, use [`regularize`](utils.md#Nearly-regular-times) to recover the range.

```@example io
z = loadtimeseries(joinpath(dir, "x.tsv"))
unit(z), timeunit(z), z isa RegularTimeseries, regularize(z) == x
```

For [dates](dates.md), rebuild the time dimension first with `regularize(relabel(z, 𝑡 => times(z)))`.
A fixed step generally cannot reproduce a monthly or yearly calendar.

## Limits of text files

Use `.jld2` if you need to preserve Julia types.
For example, a binned [spike train](../analysis/spiketrains.md) loses its `SpikeTrain` type when the `Bool` values become numbers.

| Saved | Loaded from `.tsv` |
|:---|:---|
| Name `:lfp` | String `"lfp"`, lost if the values have units |
| Metadata key `:subject` | String `"subject"` |
| Integers and `Bool` values | Usually `Float64` |
| `missing` and complex values | Strings |
| Column label `"V1"` | Symbol `:V1` |
| Column label `"ch-1"` | Expression `ch - 1` |
| Reference dimensions | Omitted |

`loadtimeseries` parses column labels as Julia expressions.
Avoid spaces and units in these labels, and use `.jld2` for arrays with more than two dimensions.

Compound units such as `m/s` or `V^2/Hz` can fail to load.
So can powers such as `V^2` when printed with superscripts, the default on macOS.
To save the numbers alone, remove units with [`ustripall`](unitful.md#Removing-and-restoring-units) first.

## Files from other programs

`loadtimeseries` expects the header written by `savetimeseries`.
For a `.csv` file, read the columns with `readdlm` and pass the measurements and times to [`Timeseries`](@ref).
The first column in this recording holds the times and the remaining two correspond to channels.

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

The channel labels come from the header, so `At("CA1")` selects the third column of the file.

If a measurement is missing, `readdlm` can return an empty string or a marker such as `NA`.
Here we replace the middle measurement of channel `CA1` with `NA` and convert nonnumeric entries to `NaN`.

```@example io
write(file, "time,V1,CA1\n0.0,1.2,0.3\n0.1,1.1,NA\n0.2,0.9,0.4\n")
table, header = readdlm(file, ','; header = true)
t = Float64.(table[:, 1])
data = [v isa Number ? Float64(v) : NaN for v in table[:, 2:end]]
```

Load `DataInterpolations` to [impute missing values](../analysis/interpolation.md#Missing-values) at known times.
If whole rows are missing, gaps in the time axis can make `regularize` fail.
Use [`resample`](../analysis/interpolation.md#New-time-points) to interpolate onto a regular time axis.

## Spectra and several arrays

`savetimeseries` takes a time series.
To store a spectrum alongside the series in the same file, use `jldsave` from `JLD2`.

```@example io
S = Spectrum(0.0:0.5:2.0, rand(5))
jldsave(joinpath(dir, "results.jld2"); S, x)
load(joinpath(dir, "results.jld2"), "S") == S
```

## Missing dimension types

A `.jld2` file stores the type of each dimension.
If a package defining a custom dimension is unavailable, `JLD2.load` can fail to reconstruct the array.
[`loadtoolsarray`](@ref) substitutes a generic `Dim{name}` for each missing type and preserves the labels.

```@example io
loadtoolsarray(joinpath(dir, "results.jld2"), "x") == x
```

All the dimension types in `x` are available, so the result matches the original series.
To read several arrays this way, pass `typemap = toolsarray_typemap` to `jldopen`.

## Reference

```@docs
savetimeseries
savets
loadtimeseries
loadts
loadtoolsarray
toolsarray_typemap
```
