import React from 'react';
import ObjectiveBadge from '../components/ObjectiveBadge';
import { projectDetails } from '../data/dummyData';
import { Target, Cpu, Code2, Users, HelpCircle, CheckCircle2 } from 'lucide-react';

export default function About() {
  return (
    <div style={{ padding: '3.5rem 0', backgroundColor: 'var(--bg-light)' }}>
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <ObjectiveBadge text="Project Overview & System Architecture" />
          <h1 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '0.75rem' }}>
            {projectDetails.title}
          </h1>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-muted)', maxWidth: '750px', margin: '0 auto' }}>
            {projectDetails.department} | {projectDetails.institution} ({projectDetails.academicYear})
          </p>
        </div>

        {/* Problem Statement & Proposed Solution */}
        <div className="grid-2" style={{ marginBottom: '2.5rem' }}>
          <div className="card" style={{ borderTop: '4px solid var(--danger-color)' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <HelpCircle size={22} style={{ color: 'var(--danger-color)' }} /> Problem Statement
            </h3>
            <p style={{ color: 'var(--text-main)', fontSize: '0.95rem', lineHeight: '1.7' }}>
              {projectDetails.problemStatement}
            </p>
          </div>

          <div className="card" style={{ borderTop: '4px solid var(--success-color)' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={22} style={{ color: 'var(--success-color)' }} /> Proposed Solution
            </h3>
            <p style={{ color: 'var(--text-main)', fontSize: '0.95rem', lineHeight: '1.7' }}>
              {projectDetails.proposedSolution}
            </p>
          </div>
        </div>

        {/* Project Objectives 1 - 4 */}
        <div className="card" style={{ marginBottom: '2.5rem' }}>
          <h3 style={{ fontSize: '1.35rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Target size={24} style={{ color: 'var(--primary-color)' }} /> Project Objectives
          </h3>

          <div className="grid-2" style={{ gap: '1.25rem' }}>
            {projectDetails.objectives.map((obj) => (
              <div key={obj.id} style={{ padding: '1rem', backgroundColor: 'var(--bg-subtle)', borderRadius: '8px' }}>
                <span className="badge badge-info" style={{ marginBottom: '0.5rem' }}>Objective {obj.id}</span>
                <h4 style={{ fontSize: '1.05rem', fontWeight: '700', marginBottom: '0.35rem' }}>
                  {obj.title.split(': ')[1] || obj.title}
                </h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  {obj.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Technology Stack Grid */}
        <div className="card" style={{ marginBottom: '2.5rem' }}>
          <h3 style={{ fontSize: '1.35rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Code2 size={24} style={{ color: 'var(--secondary-color)' }} /> Technology Stack
          </h3>

          <div className="grid-3" style={{ gap: '1rem' }}>
            {projectDetails.technologyUsed.map((tech, index) => (
              <div key={index} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  {tech.category}
                </span>
                <h4 style={{ fontSize: '1rem', fontWeight: '700', marginTop: '0.25rem', color: 'var(--primary-color)' }}>
                  {tech.detail}
                </h4>
              </div>
            ))}
          </div>
        </div>

        {/* Team Members & Guide */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <h3 style={{ fontSize: '1.35rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={24} style={{ color: 'var(--primary-color)' }} /> Project Team Members
            </h3>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Project Guide: <strong>{projectDetails.guide}</strong>
            </span>
          </div>

          <div className="grid-4" style={{ gap: '1rem' }}>
            {projectDetails.teamMembers.map((member, index) => (
              <div key={index} style={{ padding: '1.25rem', textAlign: 'center', backgroundColor: 'var(--bg-subtle)', borderRadius: '8px' }}>
                <div style={{ 
                  width: '48px', 
                  height: '48px', 
                  backgroundColor: 'var(--primary-light)', 
                  color: 'var(--primary-color)', 
                  borderRadius: '50%', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontWeight: '700',
                  margin: '0 auto 0.75rem auto'
                }}>
                  {member.name.charAt(0)}
                </div>
                <h4 style={{ fontSize: '1rem', fontWeight: '700' }}>{member.name}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--primary-color)', fontWeight: '600', margin: '0.2rem 0' }}>{member.usn}</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
