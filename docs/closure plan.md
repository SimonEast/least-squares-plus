I'd like to create a new version of this script (called `closure-adjust.js`) that uses a similar technique, but instead of working with 3 sides of a right-angled triangle, it tackles a slightly different (but related) problem:

- It should receive 3 pairs of bearings (or "azimuths", in decimal degrees) and distances for 3 sides of a triangle

- The bearings and distances will not "close" or meet exactly back at the origin, but the goal is to adjust each bearing and distance slightly (by the minimum amount, using least squares) so that it does "close" exactly back at the origin point

- It should also accept 6 "error tolerance" values, 1 for each bearing and distance. This defines how much each measurement can be adjusted, allowing certain measurements to be "trusted" more than others. 
  - If a measurement has a low error tolerance, it means it can only be adjusted slightly, while a high error tolerance means it can be adjusted more freely to achieve closure.

The previous script accepts 3 sides of a right-angled triangle - whereby the model accepts 2 sides and returns the third. In this new script, it will work with any triangle defined by 3 pairs of bearings and distances, and the model function may need to take 2 pairs of bearings and distances and calculate the third pair, while also adjusting all pairs to achieve closure. I'm not sure how the library will handle this, but it may require a more complex model function.

It may be necessary to convert the bearings and distances into Cartesian coordinates (x, y) for the calculations, and then convert back to bearings and distances after the adjustments are made -- I'm not sure.

Once complete, the script should output the:
- adjusted bearings and distances
- residuals
- sum of squared residuals
- total adjustment made to achieve closure