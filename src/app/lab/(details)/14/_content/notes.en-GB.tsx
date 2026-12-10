import { Code } from "@/app/lab/_components";
import type { Unit14Content } from "./types";

const content: Unit14Content = {
  intro: (
    <>
      The globe&apos;s dots are worked out at build time: a Fibonacci sphere
      spreads points evenly, <Code>geoContains</Code> keeps the ones on land,
      and the page only reads the JSON. Great-circle arcs join the stops, and an
      opaque occluder sphere hides the far side.
    </>
  ),
  demoCaption:
    "Drag to turn the globe. Above, switch the land data (reversed winding is the wrong example) and the occluder.",
  demoLabels: {
    land: "world-atlas",
    reversed: "Reversed winding",
    occluder: "Occluder",
  },
  steps: [
    {
      id: "lat-lon",
      title: (
        <>
          Write <Code>latLonToVector3(lat, lon, radius)</Code>, with unit tests
        </>
      ),
      done: true,
    },
    {
      id: "points-script",
      title: (
        <>
          Write the build script: take Fibonacci-sphere points, keep those{" "}
          <Code>geoContains</Code> places on <Code>land-110m.json</Code>, and
          write JSON
        </>
      ),
      done: true,
    },
    {
      id: "reversed",
      title:
        "Wrong example: run it again with the outer rings reversed; predict first, then look",
      done: true,
    },
    {
      id: "arcs",
      title:
        "Draw great-circle arcs between Tangier, Mecca, Delhi and Quanzhou, raised by distance",
      done: true,
    },
    {
      id: "occluder",
      title: "Add the occluder sphere and compare with and without it",
      done: true,
    },
  ],
  concepts: [
    {
      title: "Latitude and longitude to 3D",
      body: (
        <>
          Latitude splits the radius into a height <Code>y = r·sin(lat)</Code>{" "}
          and the radius of its circle of latitude, <Code>r·cos(lat)</Code>.
          Longitude picks the direction round that circle. Longitude 0 faces +z,
          so <Code>z</Code> takes the cosine and <Code>x</Code> the sine, and
          east is to the right. <Code>Math.sin</Code> takes radians, so convert
          degrees with <Code>MathUtils.degToRad</Code> first.
        </>
      ),
    },
    {
      title: "Fibonacci sphere",
      body: (
        <>
          Point i has height <Code>y = 1 − 2(i + 0.5)/n</Code>, evenly spaced,
          latitude <Code>asin(y)</Code>, and turns one golden angle (about
          137.5°) further in longitude. A band of a sphere has an area set by
          its height alone, so even heights give every band the same area; the
          golden angle keeps points from lining up. Of 20,000 points, 5,792
          (about 29%) are on land, matching the share of the Earth&rsquo;s
          surface.
        </>
      ),
    },
    {
      title: "geoContains and winding",
      body: (
        <>
          <Code>geoContains</Code> takes <Code>[lon, lat]</Code>, longitude
          first, and normalises longitudes past ±180° itself. On a sphere every
          ring splits the surface in two, and the winding decides which part is
          inside; d3 winds exterior rings clockwise, the opposite of RFC 7946.
        </>
      ),
    },
    {
      title: "Slerp and lift",
      body: (
        <>
          <Code>p(t) = a·sin((1 − t)θ)/sin θ + b·sin(tθ)/sin θ</Code> turns the
          same angle each step; lerp cuts through the sphere, and lerp then
          normalise spaces the points unevenly. Multiplying by{" "}
          <Code>1 + liftPerRadian·θ·sin(πt)</Code> keeps both ends on the
          surface and raises longer arcs higher. Equal points avoid 0 / 0;
          antipodal points throw a <Code>RangeError</Code>.
        </>
      ),
    },
    {
      title: "The occluder",
      body: (
        <>
          Points and lines write no depth, so the far side shows through. An
          opaque black sphere inside (radius 0.99) that writes depth hides it
          while they keep depth testing. The radius is just under 1 so the
          points sit clearly in front of it, avoiding z-fighting.
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "Reversed winding fills the whole sphere",
      symptom:
        "With every ring reversed, all 20,000 points are kept: land and ocean are both covered and no outline shows.",
      cause:
        "On a sphere every ring splits the surface in two, and the winding decides which part is inside. Reversed, each landmass's inside becomes the whole sphere minus that landmass. A MultiPolygon contains a point if any of its polygons does, and no point lies on every landmass at once, so every point is inside some reversed polygon.",
      fix: (
        <>
          Use <Code>land-110m.json</Code> from <Code>world-atlas</Code>, made
          for d3, and do not hand RFC 7946 GeoJSON (exterior rings
          anticlockwise) to d3 unchanged. Only a single landmass gives
          &ldquo;empty land, dotted ocean&rdquo;.
        </>
      ),
    },
    {
      title: "The occluder drawn after the points hides the near side",
      symptom: (
        <>
          With <Code>renderOrder={"{1}"}</Code> on the occluder, turning it on
          hides the points facing the camera.
        </>
      ),
      cause: (
        <>
          <Code>pointsMaterial</Code> is not <Code>transparent</Code>, so the
          points share the opaque list with the occluder, drawn by{" "}
          <Code>renderOrder</Code> from low to high. The points go first and
          write no depth, so the occluder passes the depth test and paints over
          them.
        </>
      ),
      fix: (
        <>
          Give the occluder <Code>renderOrder={"{-1}"}</Code>, before everything
          at the default 0. The arcs are <Code>transparent</Code> and drawn
          after the opaque list anyway.
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "land",
      body: "Coastlines are clear, the oceans have no dots, and the poles do not bunch up.",
    },
    {
      id: "date-line",
      body: "The part of Russia across the date line shows correctly.",
    },
    {
      id: "arcs",
      body: "The cities sit where a real map puts them, and the long arcs visibly curve.",
    },
    {
      id: "occluder",
      body: "Turning the globe, the route and dots on the far side are hidden.",
    },
  ],
};

export default content;
