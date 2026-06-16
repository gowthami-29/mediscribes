import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { consultationsApi } from '@/api/consultations'
import { apiClient } from '@/api/client'

import {
  Save,
  CheckCircle,
  Loader2,
  Download
} from 'lucide-react'

import toast from 'react-hot-toast'

interface Props {
  consultationId: string
}

export default function SOAPEditor({
  consultationId
}: Props) {

  const [fields, setFields] = useState({
    subjective: '',
    objective: '',
    assessment: '',
    plan: ''
  })

  const [isAutoSaving, setIsAutoSaving] =
    useState(false)

  const lastSavedFields = useRef(
    JSON.stringify(fields)
  )

  // =========================
  // FETCH REPORT
  // =========================

  const {
    data: reportData,
    isLoading: reportLoading,
    refetch
  } = useQuery({

    queryKey: ['report', consultationId],

    queryFn: async () => {

      const res =
        await consultationsApi.getReport(
          consultationId
        )

      console.log(
        "REPORT FETCHED:",
        res
      )

      return res
    },

    retry: 10,

    retryDelay: 1000,

    refetchOnWindowFocus: true,

    onSuccess: (data: any) => {

      if (data) {

        const loaded = {

          subjective:
            data.subjective || '',

          objective:
            data.objective || '',

          assessment:
            data.assessment || '',

          plan:
            data.plan || '',
        }

        console.log(
          "SETTING SOAP:",
          loaded
        )

        setFields(loaded)

        lastSavedFields.current =
          JSON.stringify(loaded)
      }
    },

    onError: () => {

      toast.error(
        'SOAP report not found'
      )
    }

  } as any)

  // =========================
  // AUTO REFRESH
  // =========================

  useEffect(() => {

    const timer = setTimeout(() => {

      refetch()

    }, 2000)

    return () =>
      clearTimeout(timer)

  }, [refetch])

  // =========================
  // SAVE REPORT
  // =========================

  const saveMut = useMutation({

    mutationFn: () =>
      consultationsApi.updateReport(
        consultationId,
        fields
      ),

    onSuccess: () => {

      lastSavedFields.current =
        JSON.stringify(fields)

      setIsAutoSaving(false)

      toast.success(
        'SOAP draft saved'
      )
    },

    onError: () => {

      setIsAutoSaving(false)

      toast.error(
        'Save failed'
      )
    }
  })

  // =========================
  // AUTO SAVE
  // =========================

  useEffect(() => {

    const timer = setInterval(() => {

      const current =
        JSON.stringify(fields)

      if (
        current !==
          lastSavedFields.current &&
        fields.subjective.length > 0
      ) {

        setIsAutoSaving(true)

        saveMut.mutate()
      }

    }, 10000)

    return () =>
      clearInterval(timer)

  }, [fields])

  // =========================
  // APPROVE REPORT
  // =========================

  const approveMut = useMutation({

    mutationFn: () =>
      consultationsApi.approveReport(
        consultationId,
        ''
      ),

    onSuccess: () =>
      toast.success(
        'Report approved'
      ),

    onError: () =>
      toast.error(
        'Approval failed'
      ),
  })

  // =========================
  // EXPORT REPORT
  // =========================

  const exportMut = useMutation({

    mutationFn: () =>
      apiClient
        .get(
          `/consultations/${consultationId}/export`
        )
        .then(r => r.data),

    onSuccess: (data: any) => {

      const blob = new Blob(
        [data.content],
        { type: 'text/plain' }
      )

      const url =
        window.URL.createObjectURL(blob)

      const a =
        document.createElement('a')

      a.href = url

      a.download =
        data.filename || 'report.txt'

      a.click()

      toast.success(
        'Report exported'
      )
    },

    onError: () =>
      toast.error(
        'Export failed'
      ),
  })

  // =========================
  // SOAP SECTIONS
  // =========================

  const SECTIONS = [

    {
      key: 'subjective',
      label: 'S — Subjective',
      color: '#5a3fad',
      placeholder:
        "Patient symptoms..."
    },

    {
      key: 'objective',
      label: 'O — Objective',
      color: '#0e7c4a',
      placeholder:
        'Vitals and findings...'
    },

    {
      key: 'assessment',
      label: 'A — Assessment',
      color: '#e67e22',
      placeholder:
        'Diagnosis...'
    },

    {
      key: 'plan',
      label: 'P — Plan',
      color: '#2980b9',
      placeholder:
        'Treatment plan...'
    },
  ]

  // =========================
  // LOADING
  // =========================

  if (reportLoading) {

    return (

      <div
        style={{
          textAlign: 'center',
          padding: 40
        }}
      >

        <Loader2
          size={24}
          className="animate-spin"
        />

      </div>
    )
  }

  // =========================
  // UI
  // =========================

  return (

    <div>

      {/* SAVE STATUS */}

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginBottom: 12
        }}
      >

        {isAutoSaving ? (

          <div
            style={{
              display: 'flex',
              gap: 6,
              fontSize: 12
            }}
          >

            <Loader2
              size={12}
              className="animate-spin"
            />

            Auto-saving...

          </div>

        ) : (

          <div
            style={{
              fontSize: 12,
              color: '#0e7c4a'
            }}
          >

            All changes saved

          </div>
        )}
      </div>

      {/* SOAP FIELDS */}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        }}
      >

        {SECTIONS.map((section) => (

          <div key={section.key}>

            <label
              style={{
                display: 'block',
                marginBottom: 6,
                color: section.color,
                fontWeight: 700
              }}
            >

              {section.label}

            </label>

            <textarea

              value={
                fields[
                  section.key as keyof typeof fields
                ]
              }

              onChange={(e) =>
                setFields((f) => ({
                  ...f,
                  [section.key]:
                    e.target.value
                }))
              }

              placeholder={
                section.placeholder
              }

              rows={5}

              className="form-control"

              style={{
                resize: 'vertical',
                lineHeight: 1.6
              }}
            />
          </div>
        ))}
      </div>

      {/* ACTION BUTTONS */}

      <div
        style={{
          display: 'flex',
          gap: 10,
          justifyContent: 'flex-end',
          marginTop: 20
        }}
      >

        <button
          onClick={() =>
            exportMut.mutate()
          }
        >

          <Download size={14} />

          Export

        </button>

        <button
          onClick={() =>
            saveMut.mutate()
          }
        >

          <Save size={14} />

          Save

        </button>

        <button
          onClick={() =>
            approveMut.mutate()
          }
        >

          <CheckCircle size={14} />

          Approve

        </button>

      </div>

    </div>
  )
}