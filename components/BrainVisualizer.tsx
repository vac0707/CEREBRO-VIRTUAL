
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { BrainState, Node, Link } from '../types';

interface BrainVisualizerProps {
  brainState: BrainState;
}

export const BrainVisualizer: React.FC<BrainVisualizerProps> = ({ brainState }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const nodes: Node[] = [];
    const links: Link[] = [];

    // Generate a brain-like structure
    const clusters = 5;
    for (let c = 0; c < clusters; c++) {
      const centerX = width / 2 + (Math.random() - 0.5) * width * 0.4;
      const centerY = height / 2 + (Math.random() - 0.5) * height * 0.4;
      
      for (let i = 0; i < 20; i++) {
        const id = `node-${c}-${i}`;
        nodes.push({
          id,
          label: `Synapse-${c}-${i}`,
          group: c,
          val: Math.random() * 2 + 1
        });

        // Connect to center or previous nodes in cluster
        if (i > 0) {
          links.push({
            source: id,
            target: `node-${c}-${Math.floor(Math.random() * i)}`
          });
        }
      }
    }

    // Connect clusters
    for (let c = 0; c < clusters; c++) {
      links.push({
        source: `node-${c}-0`,
        target: `node-${(c + 1) % clusters}-0`
      });
    }

    const simulation = d3.forceSimulation(nodes as any)
      .force("link", d3.forceLink(links).id((d: any) => d.id).distance(50))
      .force("charge", d3.forceManyBody().strength(-150))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius(20));

    const linkElements = svg.append("g")
      .attr("stroke", "#1e293b")
      .attr("stroke-opacity", 0.4)
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke-width", 1);

    const nodeElements = svg.append("g")
      .selectAll("circle")
      .data(nodes)
      .join("circle")
      .attr("r", (d) => d.val)
      .attr("fill", (d) => {
        const colors = ["#22d3ee", "#818cf8", "#c084fc", "#2dd4bf", "#38bdf8"];
        return colors[d.group % colors.length];
      })
      .attr("filter", "blur(1px)");

    simulation.on("tick", () => {
      linkElements
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      nodeElements
        .attr("cx", (d: any) => d.x)
        .attr("cy", (d: any) => d.y);
    });

    // Handle Animation based on state
    const updateAnimation = () => {
      const activity = brainState.isThinking ? 2 : 0.5;
      
      nodeElements.transition()
        .duration(1000)
        .attr("r", (d) => d.val * (1 + (brainState.isThinking ? Math.random() : 0.2)))
        .attr("opacity", brainState.isThinking ? 1 : 0.4);

      linkElements.transition()
        .duration(1000)
        .attr("stroke", brainState.isThinking ? "#06b6d4" : "#1e293b")
        .attr("stroke-opacity", brainState.isThinking ? 0.8 : 0.3)
        .attr("stroke-width", brainState.isThinking ? 1.5 : 0.5);
    };

    updateAnimation();

    return () => {
      simulation.stop();
    };
  }, [brainState.isThinking]);

  return (
    <svg 
      ref={svgRef} 
      className="w-full h-full opacity-60"
      viewBox={`0 0 ${window.innerWidth} ${window.innerHeight}`}
    />
  );
};
