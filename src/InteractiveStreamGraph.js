import React, { Component } from "react";
import * as d3 from "d3";

class InteractiveStreamGraph extends Component {
  componentDidUpdate() {
    const chartData = this.props.csvData;
    console.log("Rendering chart with data:", chartData);
    // Don't render if data is empty
    if (!chartData || chartData.length === 0) {
      return;
    }

    // Define the LLM model names to visualize
    const llmModels = ["GPT-4", "Gemini", "PaLM-2", "Claude", "LLaMA-3.1"];
    const llmModelsReversed = [
      "LLaMA-3.1",
      "Claude",
      "PaLM-2",
      "Gemini",
      "GPT-4",
    ];

    // Write the D3.js code to create the interactive streamgraph visualization here
    const colors = {
      "GPT-4": "#e41a1c",
      Gemini: "#377eb8",
      "PaLM-2": "#4daf4a",
      Claude: "#984ea3",
      "LLaMA-3.1": "#ff7f00",
    };

    // Clear previous content
    d3.select(".svg_parent").selectAll("*").remove();

    // Set up dimensions and margins
    const margin = { top: 40, right: 120, bottom: 40, left: 50 };
    const width = 600 - margin.left - margin.right;
    const height = 500 - margin.top - margin.bottom;

    const svg = d3
      .select(".svg_parent")
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Prepare data (dates are already parsed by FileUpload component)
    const processedData = chartData.map((d) => ({
      date: d.Date, // Date is already parsed
      "GPT-4": +d["GPT-4"],
      Gemini: +d["Gemini"],
      "PaLM-2": +d["PaLM-2"],
      Claude: +d["Claude"],
      "LLaMA-3.1": +d["LLaMA-3.1"],
    }));

    // Create stack
    const stack = d3
      .stack()
      .keys(llmModels)
      .order(d3.stackOrderNone)
      .offset(d3.stackOffsetWiggle);

    const series = stack(processedData);

    // Set up scales
    const x = d3
      .scaleTime()
      .domain(d3.extent(processedData, (d) => d.date))
      .range([0, width]);

    const y = d3
      .scaleLinear()
      .domain([
        d3.min(series, (d) => d3.min(d, (d) => d[0])),
        d3.max(series, (d) => d3.max(d, (d) => d[1])),
      ])
      .range([height, 0]);

    // Create area generator
    const area = d3
      .area()
      .x((d) => x(d.data.date))
      .y0((d) => y(d[0]))
      .y1((d) => y(d[1]))
      .curve(d3.curveBasis);

    // Draw the streamgraph
    svg
      .selectAll(".layer")
      .data(series)
      .enter()
      .append("path")
      .attr("class", "layer")
      .attr("d", area)
      .attr("fill", (d) => colors[d.key])
      .attr("opacity", 0.8)
      .on("mouseover", function (event, d) {
        // Highlight the hovered stream
        d3.select(this).attr("opacity", 1);
        showTooltip(event, d);
      })
      .on("mousemove", function (event, d) {
        updateTooltip(event, d);
      })
      .on("mouseout", function () {
        d3.select(this).attr("opacity", 0.8);
        hideTooltip();
      });

    // Add X axis
    svg
      .append("g")
      .attr("transform", `translate(0,${height})`)
      .call(
        d3
          .axisBottom(x)
          .ticks(d3.timeMonth.every(1))
          .tickFormat(d3.timeFormat("%b"))
      )
      .selectAll("text")
      .style("text-anchor", "middle");

    // Create legend (reversed order to match streamgraph visual stacking)
    const legend = d3
      .select(".svg_parent")
      .append("g")
      .attr(
        "transform",
        `translate(${width + margin.left + 20}, ${margin.top})`
      );

    llmModelsReversed.forEach((model, i) => {
      const legendRow = legend
        .append("g")
        .attr("transform", `translate(0, ${i * 25})`);

      legendRow
        .append("rect")
        .attr("width", 15)
        .attr("height", 15)
        .attr("fill", colors[model]);

      legendRow
        .append("text")
        .attr("x", 20)
        .attr("y", 12)
        .text(model)
        .style("font-size", "12px")
        .style("text-anchor", "start");
    });

    // Tooltip setup
    let tooltip = d3.select("body").select(".streamgraph-tooltip");

    // Remove any existing tooltip first
    if (!tooltip.empty()) {
      tooltip.remove();
    }

    // Create new tooltip
    tooltip = d3
      .select("body")
      .append("div")
      .attr("class", "streamgraph-tooltip")
      .style("position", "absolute")
      .style("visibility", "hidden")
      .style("background-color", "white")
      .style("border", "1px solid #ddd")
      .style("border-radius", "5px")
      .style("padding", "10px")
      .style("box-shadow", "0 2px 4px rgba(0,0,0,0.2)")
      .style("pointer-events", "none")
      .style("z-index", "1000");

    function showTooltip(event, d) {
      tooltip.style("visibility", "visible");
      updateTooltip(event, d);
    }

    function updateTooltip(event, d) {
      // Clear previous content
      tooltip.html("");

      const modelName = d.key;
      const modelColor = colors[modelName];

      // Create mini bar chart
      const tooltipWidth = 250;
      const tooltipHeight = 180;
      const tooltipMargin = { top: 30, right: 15, bottom: 50, left: 50 };
      const chartWidth =
        tooltipWidth - tooltipMargin.left - tooltipMargin.right;
      const chartHeight =
        tooltipHeight - tooltipMargin.top - tooltipMargin.bottom;

      // Add title
      tooltip
        .append("div")
        .style("font-weight", "bold")
        .style("margin-bottom", "5px")
        .style("text-align", "center")
        .text(modelName);

      const tooltipSvg = tooltip
        .append("svg")
        .attr("width", tooltipWidth)
        .attr("height", tooltipHeight);

      const tooltipG = tooltipSvg
        .append("g")
        .attr(
          "transform",
          `translate(${tooltipMargin.left},${tooltipMargin.top})`
        );

      // Prepare data for bar chart
      const barData = processedData.map((item) => ({
        date: item.date,
        value: item[modelName],
      }));

      // Scales for bar chart
      const xBar = d3
        .scaleBand()
        .domain(barData.map((d) => d.date))
        .range([0, chartWidth])
        .padding(0.2);

      const yBar = d3
        .scaleLinear()
        .domain([0, d3.max(barData, (d) => d.value)])
        .nice()
        .range([chartHeight, 0]);

      // Draw bars
      tooltipG
        .selectAll(".bar")
        .data(barData)
        .enter()
        .append("rect")
        .attr("class", "bar")
        .attr("x", (d) => xBar(d.date))
        .attr("y", (d) => yBar(d.value))
        .attr("width", xBar.bandwidth())
        .attr("height", (d) => chartHeight - yBar(d.value))
        .attr("fill", modelColor)
        .attr("stroke", "none");

      // Add X axis
      const xAxis = tooltipG
        .append("g")
        .attr("transform", `translate(0,${chartHeight})`)
        .call(d3.axisBottom(xBar).tickFormat(d3.timeFormat("%b")));

      xAxis
        .selectAll("text")
        .style("font-size", "9px")
        .attr("transform", "rotate(-45)")
        .style("text-anchor", "end");

      xAxis.selectAll("line").attr("stroke", "#666");

      xAxis.select(".domain").attr("stroke", "#666");

      // Add Y axis
      const yAxis = tooltipG.append("g").call(d3.axisLeft(yBar).ticks(5));

      yAxis.selectAll("text").style("font-size", "9px");

      yAxis.selectAll("line").attr("stroke", "#666");

      yAxis.select(".domain").attr("stroke", "#666");

      // Position tooltip
      tooltip
        .style("left", event.pageX + 15 + "px")
        .style("top", event.pageY - 100 + "px");
    }

    function hideTooltip() {
      tooltip.style("visibility", "hidden");
    }
  }

  render() {
    return (
      <svg
        style={{
          width: 600,
          height: 500,
          marginTop: "80px",
          display: "block",
          marginLeft: "auto",
          marginRight: "auto",
        }}
        className="svg_parent"
      ></svg>
    );
  }
}

export default InteractiveStreamGraph;
