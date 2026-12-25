```@meta
CurrentModule = MoreMaps
```

# Reference

`Chart(; backend, progress, leaf, expansion)` holds the settings of a map. The same four can be given as positional arguments in any order. [Basics](index.md#Basics) explains each one. The default expansion, `NoExpansion()`, pairs the inputs element by element.

```@autodocs
Modules=[MoreMaps,
    Base.get_extension(MoreMaps, :DaggerExt),
    Base.get_extension(MoreMaps, :TermExt),
    Base.get_extension(MoreMaps, :ProgressLoggingExt),
    Base.get_extension(MoreMaps, :OhMyThreadsExt),
    Base.get_extension(MoreMaps, :PolyesterExt),
    Base.get_extension(MoreMaps, :DimensionalDataExt)]
```
