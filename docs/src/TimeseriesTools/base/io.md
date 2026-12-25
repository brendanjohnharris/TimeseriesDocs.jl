```@meta
CurrentModule = TimeseriesBase
```

# Saving and loading

You can save a time series to a file and load it again, either unchanged, or as a text table that other
programs can read:

| Task | Function | Package |
|:---|:---|:---|
| Save and load a series, unchanged | [`savetimeseries`](@ref), [`loadtimeseries`](@ref) | [`JLD2`](https://github.com/JuliaIO/JLD2.jl) |
| Save and load a text table | [`savetimeseries`](@ref), [`loadtimeseries`](@ref) | none |
| Read a table from another program | [`Timeseries`](@ref) | `DelimitedFiles` |
| Save a spectrum, or several arrays | `jldsave`, `load` | `JLD2` |
| Load an array with missing dimension types | [`loadtoolsarray`](@ref) | `JLD2` |

## One time series

[`savetimeseries`](@ref) writes a time series to a file, and [`loadtimeseries`](@ref) reads the file. The
extension of the file name sets the format. For use in Julia, choose `.jld2`, which keeps everything and
needs `JLD2`:

```@example io
using TimeseriesTools, Unitful, JLD2
x = Timeseries(rand(5), (0.0:0.1:0.4) * u"s") * u"V"
dir = mktempdir()                              # a temporary folder
savetimeseries(joinpath(dir, "x.jld2"), x)
y = loadtimeseries(joinpath(dir, "x.jld2"))
y == x
```

`savets` and `loadts` are short names for the same functions.

## Text files

With the extension `.tsv`, `savetimeseries` writes a plain-text table for programs other than Julia:

```@example io
savetimeseries(joinpath(dir, "x.tsv"), x)
print(read(joinpath(dir, "x.tsv"), String))
```

- The first column of the table holds the times.
- The four lines that start with `#` are the header: the name, the metadata, the reference dimensions, and
  the names of the dimensions. A line is empty if the series has no such entry.
- A reference dimension is what remains of a dimension after you select a single element, such as one
  variable of several.
- The table holds plain numbers. Units and the type of dates are recorded in the header, so both come back
  when you load the file.

The times come back as a vector, so a loaded series is not regular until you call [`regularize`](@ref):

```@example io
z = loadtimeseries(joinpath(dir, "x.tsv"))
unit(z), timeunit(z), z isa RegularTimeseries, regularize(z) == x
```

If the times are dates, relabel the series first: `regularize(relabel(z, 𝑡 => times(z)))`. If the sampling period is a
month or a year, the regular time axis cannot be restored.

## Limits of text files

A text file does not keep everything, so use `.jld2` if one of these changes matters:

| Saved | Loaded |
|:---|:---|
| Name, such as `:lfp` | string, `"lfp"`; lost if the values have units |
| Metadata key, such as `:subject` | string, `"subject"` |
| Integers and `Bool` values | usually `Float64` |
| `missing` and complex values | strings |
| Label `"V1"` | symbol, `:V1` |
| Label `"ch-1"` | expression, `ch - 1` |
| Reference dimensions | not read back |

- Labels change because they are read back as Julia code.
- A loaded spike train is no longer a [`SpikeTrain`](@ref), because its `Bool` values became numbers.

Some series cannot be saved as text and loaded again:

- Series with more than two dimensions.
- Series with a space or a unit in a label.
- Series with compound units, such as `m/s` or `V^2/Hz`, and on macOS also powers, such as `V^2`. Remove the
  units with [`ustripall`](@ref) before you save.

## Files from other programs

[`loadtimeseries`](@ref) expects the layout that [`savetimeseries`](@ref) writes. To use a table from another
program, read its columns and pass them to [`Timeseries`](@ref). In this `.csv` file, the times are in the
first column:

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

If cells are empty, or hold a text such as `NA`, turn them into `NaN`:

```julia
t = Float64.(table[:, 1])
data = [v isa Number ? Float64(v) : NaN for v in table[:, 2:end]]
```

[`impute`](../analysis/interpolation.md#Missing-values) can then fill these gaps. If whole rows are missing,
`regularize` throws an error, since the times are not evenly spaced. Use
[`resample`](../analysis/interpolation.md#New-time-points) instead.

## Spectra and several arrays

`savetimeseries` accepts time series only. To save a spectrum, or several arrays in one file, use `JLD2`
directly:

```@example io
S = Spectrum(0.0:0.5:2.0, rand(5))
jldsave(joinpath(dir, "results.jld2"); S, x)
load(joinpath(dir, "results.jld2"), "S") == S
```

## Missing dimension types

A `.jld2` file stores the full type of an array, including the types of its dimensions. If a dimension was
defined with `@dim` in a package that is not loaded, `JLD2.load` returns an opaque struct instead of a
`ToolsArray`. [`loadtoolsarray`](@ref) rebuilds the array:

```julia
using JLD2
x = loadtoolsarray("file.jld2", "x")    # saved under the name "x"
```

- Each missing dimension type is replaced by a generic dimension, `Dim{name}`, with the same labels.
- If a file holds several arrays, open it with `jldopen`, and pass [`toolsarray_typemap`](@ref) as the keyword
  `typemap`.

## Reference

```@docs
savetimeseries
savets
loadtimeseries
loadts
loadtoolsarray
toolsarray_typemap
```
